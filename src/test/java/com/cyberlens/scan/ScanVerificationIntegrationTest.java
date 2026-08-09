package com.cyberlens.scan;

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

import static org.mockito.ArgumentMatchers.anyBoolean;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@SpringBootTest
class ScanVerificationIntegrationTest {

    @Autowired
    private ScanService scanService;

    @Autowired
    private DomainVerificationRepository verificationRepository;

    @Autowired
    private UserRepository userRepository;

    @MockBean
    private ZapClient zapClient;

    @BeforeEach
    void setUp() {
        verificationRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void testUnverifiedDomain_BypassesActiveScan() throws Exception {
        String unverifiedUrl = "https://example.com/";

        // Execute scan
        scanService.createScan(unverifiedUrl, false, null);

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
        scanService.createScan(verifiedUrl, true, user);

        // Wait for async execution to complete
        Thread.sleep(1000); 

        // Verify passive and spider were called
        verify(zapClient, atLeastOnce()).spiderScan(verifiedUrl);
        verify(zapClient, atLeastOnce()).passiveResults(verifiedUrl);

        // VERIFY ACTIVE SCAN IS CALLED
        verify(zapClient, atLeastOnce()).activeScan(eq(verifiedUrl), anyBoolean());
    }
}
