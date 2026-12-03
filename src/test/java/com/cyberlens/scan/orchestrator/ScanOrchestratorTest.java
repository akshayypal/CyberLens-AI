package com.cyberlens.scan.orchestrator;

import com.cyberlens.ai.EnrichmentMetrics;
import com.cyberlens.ai.ExplanationService;
import com.cyberlens.common.ScanStatus;
import com.cyberlens.finding.FindingRepository;
import com.cyberlens.scan.FindingsNormalizer;
import com.cyberlens.scan.Scan;
import com.cyberlens.scan.ScanRepository;
import com.cyberlens.scan.headers.HeaderCookieAnalyzer;
import com.cyberlens.scan.headers.HeaderCookieAnalyzer.HeaderCookieResult;
import com.cyberlens.scan.ssl.SslLabsClient;
import com.cyberlens.scan.ssl.SslResult;
import com.cyberlens.scan.zap.ZapClient;
import com.cyberlens.score.ScoreAggregator;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Collections;
import java.util.concurrent.Executor;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ScanOrchestratorTest {

    @Mock private ZapClient zapClient;
    @Mock private SslLabsClient sslLabsClient;
    @Mock private HeaderCookieAnalyzer headerCookieAnalyzer;
    @Mock private FindingsNormalizer findingsNormalizer;
    @Mock private ScanRepository scanRepository;
    @Mock private FindingRepository findingRepository;
    @Mock private ScoreAggregator scoreAggregator;
    @Mock private ExplanationService explanationService;
    @Mock private UrlPrioritizer urlPrioritizer;
    @Mock private ScanProgressEmitter scanProgressEmitter;

    // Use a direct executor so CompletableFuture.runAsync executes synchronously on the calling thread for tests
    private Executor aiExecutor = Runnable::run;

    private ScanOrchestrator scanOrchestrator;

    @BeforeEach
    void setUp() {
        scanOrchestrator = new ScanOrchestrator(
                zapClient, sslLabsClient, headerCookieAnalyzer, findingsNormalizer,
                scanRepository, findingRepository, scoreAggregator, explanationService, aiExecutor,
                urlPrioritizer, scanProgressEmitter
        );
    }

    @Test
    void executeScan_allStagesSucceed_producesCompleteTimingsMap() throws Exception {
        Scan scan = new Scan();
        scan.setId(java.util.UUID.randomUUID());
        scan.setUrl("https://example.com");
        scan.setDomainVerified(true);

        when(zapClient.spiderScan(anyString())).thenReturn(Collections.emptyList());
        when(urlPrioritizer.prioritize(anyList()))
                .thenReturn(new UrlPrioritizer.PrioritizationResult(Collections.emptyList(), Collections.emptyList()));
        when(zapClient.passiveResults(anyString())).thenReturn(JsonNodeFactory.instance.objectNode());
        when(sslLabsClient.analyze(anyString())).thenReturn(new SslResult("A", false, 1200L));
        when(headerCookieAnalyzer.analyze(anyString())).thenReturn(new HeaderCookieResult());
        when(findingsNormalizer.normalize(any(), any(), any(), any())).thenReturn(Collections.emptyList());
        when(explanationService.enrichAll(any())).thenReturn(new EnrichmentMetrics(2, 1, 0, 400L));
        when(explanationService.generateExecutiveSummary(any(), any())).thenReturn("Summary");

        scanOrchestrator.executeScan(scan);

        ArgumentCaptor<Scan> scanCaptor = ArgumentCaptor.forClass(Scan.class);
        // save is called 3 times: 1) RUNNING, 2) COMPLETED before AI, 3) final AI metrics/summary
        verify(scanRepository, times(3)).save(scanCaptor.capture());
        
        Scan savedScan = scanCaptor.getAllValues().get(2);
        assertEquals(ScanStatus.COMPLETED, savedScan.getStatus());

        java.util.Map<String, Object> timings = savedScan.getTimings();
        assertNotNull(timings, "Timings map should not be null");
        
        assertTrue(timings.containsKey("zap_spider_ms"));
        assertTrue(timings.containsKey("zap_active_ms"));
        assertTrue(timings.containsKey("header_cookie_ms"));
        assertTrue(timings.containsKey("ssl_labs_ms"));
        assertTrue(timings.containsKey("ssl_cache_hit"));
        assertTrue(timings.containsKey("normalization_ms"));
        assertTrue(timings.containsKey("scoring_ms"));
        assertTrue(timings.containsKey("ai_enrichment_ms"));
        assertTrue(timings.containsKey("ai_cache_hits"));
        assertTrue(timings.containsKey("ai_api_calls"));
        assertTrue(timings.containsKey("total_wall_ms"));
    }

    @Test
    void executeScan_oneStageThrows_producesPartialTimingsMap() throws Exception {
        Scan scan = new Scan();
        scan.setId(java.util.UUID.randomUUID());
        scan.setUrl("https://example.com");
        scan.setDomainVerified(true);

        // HeaderCookie throws exception, which will cause the CompletableFuture.allOf().join() to throw.
        lenient().when(zapClient.spiderScan(anyString())).thenReturn(Collections.emptyList());
        lenient().when(urlPrioritizer.prioritize(anyList()))
                .thenReturn(new UrlPrioritizer.PrioritizationResult(Collections.emptyList(), Collections.emptyList()));
        when(headerCookieAnalyzer.analyze(anyString())).thenThrow(new RuntimeException("Simulated Failure"));
        
        // Ensure other mocks delay a bit or execute successfully before the join throws
        when(sslLabsClient.analyze(anyString())).thenAnswer(invocation -> {
            Thread.sleep(50); 
            return new SslResult("A", false, 1200L);
        });

        scanOrchestrator.executeScan(scan);

        ArgumentCaptor<Scan> scanCaptor = ArgumentCaptor.forClass(Scan.class);
        verify(scanRepository, times(2)).save(scanCaptor.capture());
        
        Scan savedScan = scanCaptor.getAllValues().get(1);
        assertEquals(ScanStatus.FAILED, savedScan.getStatus());

        java.util.Map<String, Object> timings = savedScan.getTimings();
        assertNotNull(timings, "Timings map should not be null even on failure");
        
        // total_wall_ms must be there because it is placed in the catch block
        assertTrue(timings.containsKey("total_wall_ms"));
        
        // ZAP and SSL could be there or not depending on timing, but at least the map didn't fail
        // We know AI and normalization won't be there.
        assertFalse(timings.containsKey("normalization_ms"));
        assertFalse(timings.containsKey("ai_enrichment_ms"));
    }
}
