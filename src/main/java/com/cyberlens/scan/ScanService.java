package com.cyberlens.scan;

import com.cyberlens.common.ScanStatus;
import com.cyberlens.scan.orchestrator.ScanOrchestrator;
import com.cyberlens.user.User;
import com.cyberlens.verification.DomainVerification;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.net.URI;
import java.net.URISyntaxException;
import java.time.ZonedDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ScanService {

    private final ScanRepository scanRepository;
    private final ScanOrchestrator scanOrchestrator;
    private final com.cyberlens.verification.DomainVerificationRepository domainVerificationRepository;

    @SuppressWarnings("null")
    @Transactional
    public Scan createScan(String url, boolean active, User user) {
        String host = null;
        try {
            URI uri = new URI(url);
            host = uri.getHost();
            if (host == null) throw new URISyntaxException(url, "Host is null");
            if (uri.getPort() != -1 && uri.getPort() != 80 && uri.getPort() != 443) {
                host = host + ":" + uri.getPort();
            }
        } catch (URISyntaxException e) {
            throw new IllegalArgumentException("Invalid URL provided");
        }

        String domain = host.toLowerCase();
        if (domain.startsWith("www.")) {
            domain = domain.substring(4);
        }
        
        // Active intrusive scanning requires domain ownership
        boolean isVerified = false;
        if (active) {
            if (user == null) {
                throw new SecurityException("Active scans require authentication");
            }
            DomainVerification verification = domainVerificationRepository.findByDomainAndUserId(domain, user.getId())
                    .orElseThrow(() -> new SecurityException("Domain not verified for active scanning"));
            
            if (verification.getVerifiedAt() == null) {
                throw new SecurityException("Domain verification is incomplete");
            }
            isVerified = true;
        }

        boolean isPublic = user == null; // Anonymous scans are public by default, authenticated are private

        Scan scan = Scan.builder()
                .url(url)
                .domain(domain)
                .status(ScanStatus.QUEUED)
                .submittedAt(ZonedDateTime.now())
                .domainVerified(isVerified)
                .user(user)
                .isPublic(isPublic)
                .build();
        Scan savedScan = scanRepository.save(scan);
        
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    scanOrchestrator.executeScan(savedScan);
                }
            });
        } else {
            scanOrchestrator.executeScan(savedScan);
        }
        
        return savedScan;
    }

    @SuppressWarnings("null")
    public Scan getScan(UUID id) {
        return scanRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Scan not found for id: " + id));
    }

    public Page<Scan> getScanHistory(Pageable pageable) {
        return scanRepository.findByIsPublicTrueOrderBySubmittedAtDesc(pageable);
    }
    
    public Page<Scan> getScanHistoryByUser(UUID userId, Pageable pageable) {
        return scanRepository.findByUserIdOrderBySubmittedAtDesc(userId, pageable);
    }

    @Transactional
    public void updateProgress(UUID scanId, String stage, String status) {
        scanRepository.updateProgress(scanId, stage, '"' + status + '"');
    }
}
