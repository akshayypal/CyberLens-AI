package com.cyberlens.scan;

import com.cyberlens.finding.Finding;
import com.cyberlens.finding.FindingRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/scans")
public class ScanController {

    private final ScanService scanService;
    private final FindingRepository findingRepository;

    public ScanController(ScanService scanService, FindingRepository findingRepository) {
        this.scanService = scanService;
        this.findingRepository = findingRepository;
    }

    @PostMapping
    public ResponseEntity<Scan> createScan(@RequestBody Map<String, String> request) {
        String url = request.get("url");
        if (url == null || url.trim().isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        Scan scan = scanService.createScan(url);
        return ResponseEntity.status(HttpStatus.CREATED).body(scan);
    }

    @GetMapping("/{id}")
    public ResponseEntity<Scan> getScan(@PathVariable UUID id) {
        try {
            Scan scan = scanService.getScan(id);
            return ResponseEntity.ok(scan);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/{id}/findings")
    public ResponseEntity<List<Finding>> getFindings(@PathVariable UUID id) {
        try {
            // Verify scan exists
            scanService.getScan(id);
            List<Finding> findings = findingRepository.findByScanId(id);
            return ResponseEntity.ok(findings);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping
    public ResponseEntity<Page<Scan>> getScanHistory(
            @PageableDefault(size = 10) Pageable pageable
    ) {
        Page<Scan> scans = scanService.getScanHistory(pageable);
        return ResponseEntity.ok(scans);
    }
}
