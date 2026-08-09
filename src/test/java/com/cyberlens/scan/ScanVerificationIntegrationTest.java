package com.cyberlens.scan;

import com.cyberlens.scan.zap.ZapClient;
import com.cyberlens.verification.DomainVerification;
import com.cyberlens.verification.DomainVerificationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;

import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@SpringBootTest
class ScanVerificationIntegrationTest {

    @Autowired
    private ScanService scanService;

    @Autowired
    private DomainVerificationRepository verificationRepository;

    @MockBean
    private ZapClient zapClient;

    @BeforeEach
    void setUp() {
        verificationRepository.deleteAll();
    }

    @Test
    void testUnverifiedDomain_BypassesActiveScan() throws Exception {
        String unverifiedUrl = "https://example.com/";

        // Execute scan
        scanService.createScan(unverifiedUrl);

        // Wait for async execution to complete
        Thread.sleep(1000); 

        // Verify passive and spider were called
        verify(zapClient, atLeastOnce()).spiderScan(unverifiedUrl);
        verify(zapClient, atLeastOnce()).passiveResults(unverifiedUrl);

        // VERIFY ACTIVE SCAN IS NEVER CALLED
        verify(zapClient, never()).activeScan(eq(unverifiedUrl), anyBoolean());
    }

    @Test
    void testVerifiedDomain_InvokesActiveScan() throws Exception {
        String verifiedUrl = "https://verified.com/";
        String host = "verified.com";

        // Pre-verify domain
        DomainVerification verification = new DomainVerification();
        verification.setDomain(host);
        verification.setVerifiedAt(java.time.ZonedDateTime.now());
        verification.setVerificationToken("test-token");
        verificationRepository.save(verification);

        // Execute scan
        scanService.createScan(verifiedUrl);

        // Wait for async execution to complete
        Thread.sleep(1000); 

        // Verify passive and spider were called
        verify(zapClient, atLeastOnce()).spiderScan(verifiedUrl);
        verify(zapClient, atLeastOnce()).passiveResults(verifiedUrl);

        // VERIFY ACTIVE SCAN IS CALLED
        verify(zapClient, atLeastOnce()).activeScan(eq(verifiedUrl), anyBoolean());
    }
}
