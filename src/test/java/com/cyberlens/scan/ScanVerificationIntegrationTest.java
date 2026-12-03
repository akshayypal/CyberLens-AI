package com.cyberlens.scan;

import com.cyberlens.ai.EnrichmentMetrics;
import com.cyberlens.ai.ExplanationService;
import com.cyberlens.common.ScanStatus;
import com.cyberlens.scan.headers.HeaderCookieAnalyzer;
import com.cyberlens.scan.headers.HeaderCookieAnalyzer.HeaderCookieResult;
import com.cyberlens.scan.ssl.SslLabsClient;
import com.cyberlens.scan.ssl.SslResult;
import com.cyberlens.scan.zap.ZapClient;
import com.cyberlens.user.User;
import com.cyberlens.user.UserRepository;
import com.cyberlens.verification.DomainVerification;
import com.cyberlens.verification.DomainVerificationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.test.context.TestPropertySource;

import java.util.Collections;
import java.util.UUID;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@SpringBootTest
@TestPropertySource(properties = "gemini.api-key=test-dummy-key")
class ScanVerificationIntegrationTest {

    @Autowired
    private ScanService scanService;

    @Autowired
    private ScanRepository scanRepository;

    @Autowired
    private DomainVerificationRepository verificationRepository;

    @Autowired
    private UserRepository userRepository;

    @MockBean
    private ZapClient zapClient;

    @MockBean
    private SslLabsClient sslLabsClient;

    @MockBean
    private HeaderCookieAnalyzer headerCookieAnalyzer;

    @MockBean
    private ExplanationService explanationService;

    @BeforeEach
    void setUp() {
        scanRepository.deleteAll();
        verificationRepository.deleteAll();
        userRepository.deleteAll();

        when(zapClient.spiderScan(anyString())).thenReturn(Collections.emptyList());
        when(sslLabsClient.analyze(anyString())).thenReturn(new SslResult("A", false, 5L));
        when(headerCookieAnalyzer.analyze(anyString())).thenReturn(new HeaderCookieResult());
        when(explanationService.enrichAll(anyList())).thenReturn(new EnrichmentMetrics(0, 0, 0, 0L));
        when(explanationService.generateExecutiveSummary(any(), anyList())).thenReturn("Summary");
    }

    private void waitForScanCompletion(UUID scanId) throws InterruptedException {
        for (int i = 0; i < 50; i++) {
            Scan s = scanRepository.findById(scanId).orElse(null);
            if (s != null && (s.getStatus() == ScanStatus.COMPLETED || s.getStatus() == ScanStatus.FAILED)) {
                return;
            }
            Thread.sleep(100);
        }
    }

    @Test
    void testUnverifiedDomain_BypassesActiveScan() throws Exception {
        String unverifiedUrl = "https://example.com/";

        // Execute scan
        Scan scan = scanService.createScan(unverifiedUrl, false, null);
        waitForScanCompletion(scan.getId());

        // Verify passive and spider were called
        verify(zapClient, atLeastOnce()).spiderScan(unverifiedUrl);
        verify(zapClient, atLeastOnce()).passiveResults(unverifiedUrl);

        // VERIFY ACTIVE SCAN IS NEVER CALLED
        verify(zapClient, never()).activeScanUrls(anyList(), anyBoolean());
    }

    @Test
    void testVerifiedDomain_InvokesActiveScan() throws Exception {
        String verifiedUrl = "https://verified.com/";
        String host = "verified.com";

        User user = new User();
        user.setEmail("test@test.com");
        user.setPasswordHash("hash");
        user = userRepository.save(user);

        // Pre-verify domain
        DomainVerification verification = new DomainVerification();
        verification.setDomain(host);
        verification.setVerifiedAt(java.time.ZonedDateTime.now());
        verification.setVerificationToken("test-token");
        verification.setUser(user);
        verificationRepository.save(verification);

        // Execute scan
        Scan scan = scanService.createScan(verifiedUrl, true, user);
        waitForScanCompletion(scan.getId());

        // Verify passive and spider were called
        verify(zapClient, atLeastOnce()).spiderScan(verifiedUrl);
        verify(zapClient, atLeastOnce()).passiveResults(verifiedUrl);

        // VERIFY ACTIVE SCAN IS CALLED
        verify(zapClient, atLeastOnce()).activeScanUrls(anyList(), anyBoolean());
    }
}
