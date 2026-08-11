package com.cyberlens.scan.orchestrator;

import com.cyberlens.ai.ExplanationService;
import com.cyberlens.common.ScanStatus;
import com.cyberlens.finding.Finding;
import com.cyberlens.finding.FindingRepository;
import com.cyberlens.scan.FindingsNormalizer;
import com.cyberlens.scan.Scan;
import com.cyberlens.scan.ScanRepository;
import com.cyberlens.scan.headers.HeaderCookieAnalyzer;
import com.cyberlens.scan.headers.HeaderCookieAnalyzer.HeaderCookieResult;
import com.cyberlens.scan.ssl.SslLabsClient;
import com.cyberlens.scan.zap.ZapClient;
import com.cyberlens.score.ScoreAggregator;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.concurrent.CompletableFuture;

@Service
@RequiredArgsConstructor
@Slf4j
public class ScanOrchestrator {

    private final ZapClient zapClient;
    private final SslLabsClient sslLabsClient;
    private final HeaderCookieAnalyzer headerCookieAnalyzer;
    private final FindingsNormalizer findingsNormalizer;
    private final ScanRepository scanRepository;
    private final FindingRepository findingRepository;
    private final ScoreAggregator scoreAggregator;
    private final ExplanationService explanationService;
    private final java.util.concurrent.Executor aiExecutor;
    private final UrlPrioritizer urlPrioritizer;
    private final ScanProgressEmitter scanProgressEmitter;

    private void updateProgress(Scan scan, String stage, String status) {
        scan.getProgress().put(stage, status);
        scanRepository.updateProgress(scan.getId(), stage, "\"" + status + "\"");
        scanProgressEmitter.emitProgress(scan.getId(), scan.getProgress());
    }

    @jakarta.annotation.PostConstruct
    public void cleanupStuckScans() {
        log.info("Checking for orphaned RUNNING/QUEUED scans...");
        List<Scan> stuckScans = scanRepository.findByStatusIn(List.of(ScanStatus.QUEUED, ScanStatus.RUNNING));
        if (!stuckScans.isEmpty()) {
            log.info("Found {} stuck scans. Marking as FAILED.", stuckScans.size());
            for (Scan s : stuckScans) {
                s.setStatus(ScanStatus.FAILED);
                s.setCompletedAt(java.time.ZonedDateTime.now());
            }
            scanRepository.saveAll(stuckScans);
        }
    }

    @Async("scanExecutor")
    @SuppressWarnings("null")
    public void executeScan(Scan scan) {
        log.info("Starting scan execution for scan ID: {}", scan.getId());
        
        scan.setStatus(ScanStatus.RUNNING);
        scanRepository.save(scan);

        java.util.Map<String, Object> timings = new java.util.concurrent.ConcurrentHashMap<>();
        long totalStart = System.currentTimeMillis();

        try {
            updateProgress(scan, "zapSpider", "in-progress");
            updateProgress(scan, "zapActive", "pending");
            updateProgress(scan, "ssl", "pending");
            updateProgress(scan, "headers", "pending");
            updateProgress(scan, "explanations", "pending");

            CompletableFuture<JsonNode> zapFuture = CompletableFuture.supplyAsync(() -> {
                long spiderStart = System.currentTimeMillis();
                List<String> discoveredUrls = zapClient.spiderScan(scan.getUrl());
                timings.put("zap_spider_ms", System.currentTimeMillis() - spiderStart);
                updateProgress(scan, "zapSpider", "done");

                if (scan.isDomainVerified()) {
                    updateProgress(scan, "zapActive", "in-progress");
                    long activeStart = System.currentTimeMillis();
                    
                    UrlPrioritizer.PrioritizationResult pResult = urlPrioritizer.prioritize(discoveredUrls);
                    zapClient.activeScanUrls(pResult.getIncludedUrls(), true);
                    
                    timings.put("zap_active_ms", System.currentTimeMillis() - activeStart);
                    updateProgress(scan, "zapActive", "done");
                } else {
                    updateProgress(scan, "zapActive", "done"); // Not running active scan
                }
                return zapClient.passiveResults(scan.getUrl());
            });

            CompletableFuture<com.cyberlens.scan.ssl.SslResult> sslFuture = CompletableFuture.supplyAsync(() -> {
                updateProgress(scan, "ssl", "in-progress");
                com.cyberlens.scan.ssl.SslResult res = sslLabsClient.analyze(scan.getUrl());
                updateProgress(scan, "ssl", "done");
                return res;
            });

            CompletableFuture<HeaderCookieResult> hcFuture = CompletableFuture.supplyAsync(() -> {
                updateProgress(scan, "headers", "in-progress");
                long hcStart = System.currentTimeMillis();
                HeaderCookieResult res = headerCookieAnalyzer.analyze(scan.getUrl());
                timings.put("header_cookie_ms", System.currentTimeMillis() - hcStart);
                updateProgress(scan, "headers", "done");
                return res;
            });

            CompletableFuture.allOf(zapFuture, sslFuture, hcFuture).join();

            JsonNode zapAlerts = zapFuture.get();
            
            com.cyberlens.scan.ssl.SslResult sslResult = sslFuture.get();
            String sslGrade = sslResult.grade();
            timings.put("ssl_labs_ms", sslResult.durationMs());
            timings.put("ssl_cache_hit", sslResult.cacheHit());
            
            HeaderCookieResult hcResult = hcFuture.get();

            long normStart = System.currentTimeMillis();
            List<Finding> findings = findingsNormalizer.normalize(scan, zapAlerts, sslGrade, hcResult);
            findingRepository.saveAll(findings);
            timings.put("normalization_ms", System.currentTimeMillis() - normStart);

            long scoreStart = System.currentTimeMillis();
            scoreAggregator.computeAndPersist(scan, sslGrade);
            timings.put("scoring_ms", System.currentTimeMillis() - scoreStart);

            // Complete scan BEFORE AI runs
            timings.put("total_wall_ms", System.currentTimeMillis() - totalStart);
            scan.setTimings(timings);
            scan.setStatus(ScanStatus.COMPLETED);
            scan.setCompletedAt(java.time.ZonedDateTime.now());
            scanRepository.save(scan);
            log.info("Scan execution completed. Starting background AI enrichment for scan ID: {}", scan.getId());

            // AI explanations: hand off to aiExecutor so scanExecutor thread is freed up.
            CompletableFuture.runAsync(() -> {
                updateProgress(scan, "explanations", "in-progress");
                try {
                    com.cyberlens.ai.EnrichmentMetrics aiMetrics = explanationService.enrichAll(findings);
                    timings.put("ai_enrichment_ms", aiMetrics.durationMs());
                    timings.put("ai_cache_hits", aiMetrics.cacheHits());
                    timings.put("ai_api_calls", aiMetrics.apiCalls());
                    
                    String summary = explanationService.generateExecutiveSummary(scan, findings);
                    scan.setExecutiveSummary(summary);
                } catch (Exception e) {
                    log.warn("AI explanation enrichment encountered an unexpected error for scan {}: {}",
                            scan.getId(), e.getMessage());
                }
                // Persist final AI metrics and executive summary
                scan.setTimings(timings);
                scanRepository.save(scan);
                updateProgress(scan, "explanations", "done");
                scanProgressEmitter.complete(scan.getId());
                log.info("Background AI enrichment completed successfully for scan ID: {}", scan.getId());
                try {
                    log.info("Final Scan Timings: {}", new com.fasterxml.jackson.databind.ObjectMapper().writeValueAsString(timings));
                } catch(Exception ignored){}
            }, aiExecutor);

        } catch (Exception e) {
            log.error("Scan execution failed for scan ID: {}", scan.getId(), e);
            timings.put("total_wall_ms", System.currentTimeMillis() - totalStart);
            scan.setTimings(timings);
            scan.setStatus(ScanStatus.FAILED);
            scan.setCompletedAt(java.time.ZonedDateTime.now());
            scanRepository.save(scan);
            scanProgressEmitter.complete(scan.getId());
        }
    }
}
