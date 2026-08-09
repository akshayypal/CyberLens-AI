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

        try {
            CompletableFuture<JsonNode> zapFuture = CompletableFuture.supplyAsync(() -> {
                zapClient.spiderScan(scan.getUrl());
                if (scan.isDomainVerified()) {
                    zapClient.activeScan(scan.getUrl(), true);
                }
                return zapClient.passiveResults(scan.getUrl());
            });

            CompletableFuture<String> sslFuture = CompletableFuture.supplyAsync(() -> 
                sslLabsClient.analyze(scan.getUrl())
            );

            CompletableFuture<HeaderCookieResult> hcFuture = CompletableFuture.supplyAsync(() -> 
                headerCookieAnalyzer.analyze(scan.getUrl())
            );

            CompletableFuture.allOf(zapFuture, sslFuture, hcFuture).join();

            JsonNode zapAlerts = zapFuture.get();
            String sslGrade = sslFuture.get();
            HeaderCookieResult hcResult = hcFuture.get();

            List<Finding> findings = findingsNormalizer.normalize(scan, zapAlerts, sslGrade, hcResult);
            findingRepository.saveAll(findings);

            scoreAggregator.computeAndPersist(scan, sslGrade);

            // AI explanations: hand off to aiExecutor so scanExecutor thread is freed up.
            CompletableFuture.runAsync(() -> {
                try {
                    explanationService.enrichAll(findings);
                    String summary = explanationService.generateExecutiveSummary(scan, findings);
                    scan.setExecutiveSummary(summary);
                } catch (Exception e) {
                    log.warn("AI explanation enrichment encountered an unexpected error for scan {}: {}",
                            scan.getId(), e.getMessage());
                }
                scan.setStatus(ScanStatus.COMPLETED);
                scan.setCompletedAt(java.time.ZonedDateTime.now());
                scanRepository.save(scan);
                log.info("Scan execution and AI enrichment completed successfully for scan ID: {}", scan.getId());
            }, aiExecutor);

        } catch (Exception e) {
            log.error("Scan execution failed for scan ID: {}", scan.getId(), e);
            scan.setStatus(ScanStatus.FAILED);
            scan.setCompletedAt(java.time.ZonedDateTime.now());
            scanRepository.save(scan);
        }
    }
}
