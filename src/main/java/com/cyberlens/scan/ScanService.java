package com.cyberlens.scan;

import com.cyberlens.common.ScanStatus;
import com.cyberlens.scan.orchestrator.ScanOrchestrator;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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

    @Transactional
    @SuppressWarnings("null")
    public Scan createScan(String url) {
        // Basic URL validation
        String host = null;
        try {
            host = new URI(url).getHost();
            if (host == null) throw new URISyntaxException(url, "Host is null");
        } catch (URISyntaxException e) {
            throw new IllegalArgumentException("Invalid URL provided");
        }

        boolean isVerified = domainVerificationRepository.existsById(host);

        String domain = host.toLowerCase();
        if (domain.startsWith("www.")) {
            domain = domain.substring(4);
        }

        Scan scan = Scan.builder()
                .url(url)
                .domain(domain)
                .status(ScanStatus.QUEUED)
                .submittedAt(ZonedDateTime.now())
                .domainVerified(isVerified)
                .build();
        Scan savedScan = scanRepository.save(scan);
        
        scanOrchestrator.executeScan(savedScan);
        return savedScan;
    }

    @SuppressWarnings("null")
    public Scan getScan(UUID id) {
        return scanRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Scan not found for id: " + id));
    }

    @SuppressWarnings("null")
    public Page<Scan> getScanHistory(Pageable pageable) {
        return scanRepository.findAllByOrderBySubmittedAtDesc(pageable);
    }
}
