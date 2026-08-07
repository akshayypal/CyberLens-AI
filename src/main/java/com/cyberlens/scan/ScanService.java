package com.cyberlens.scan;

import com.cyberlens.common.ScanStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.URISyntaxException;
import java.time.ZonedDateTime;
import java.util.UUID;

@Service
public class ScanService {

    private final ScanRepository scanRepository;

    public ScanService(ScanRepository scanRepository) {
        this.scanRepository = scanRepository;
    }

    @Transactional
    public Scan createScan(String url) {
        // Basic URL validation
        try {
            new URI(url);
        } catch (URISyntaxException e) {
            throw new IllegalArgumentException("Invalid URL provided");
        }

        Scan scan = Scan.builder()
                .url(url)
                .status(ScanStatus.QUEUED)
                .submittedAt(ZonedDateTime.now())
                .domainVerified(false)
                .build();
        return scanRepository.save(scan);
    }

    public Scan getScan(UUID id) {
        return scanRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Scan not found for id: " + id));
    }
}
