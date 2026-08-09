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

    @GetMapping("/{id}/findings/grouped")
    @SuppressWarnings("null")
    public ResponseEntity<List<com.cyberlens.scan.dto.GroupedFindingDto>> getGroupedFindings(@PathVariable UUID id) {
        try {
            scanService.getScan(id);
            List<Finding> findings = findingRepository.findByScanId(id);

            Map<String, List<Finding>> grouped = findings.stream()
                    .collect(java.util.stream.Collectors.groupingBy(com.cyberlens.finding.FindingSignature::computeSignature));

            List<com.cyberlens.scan.dto.GroupedFindingDto> result = grouped.entrySet().stream().map(entry -> {
                String signature = entry.getKey();
                List<Finding> groupFindings = entry.getValue();
                Finding first = groupFindings.get(0);

                List<com.cyberlens.scan.dto.GroupedFindingDto.FindingInstanceDto> instances = groupFindings.stream()
                        .map(f -> new com.cyberlens.scan.dto.GroupedFindingDto.FindingInstanceDto(f.getId(), f.getRawDetail()))
                        .collect(java.util.stream.Collectors.toList());

                return com.cyberlens.scan.dto.GroupedFindingDto.builder()
                        .signature(signature)
                        .category(first.getCategory())
                        .owaspCategory(first.getOwaspCategory())
                        .source(first.getSource())
                        .severity(first.getSeverity())
                        .status(first.getStatus())
                        .aiExplanation(first.getAiExplanation())
                        .remediation(first.getRemediation())
                        .count(instances.size())
                        .instances(instances)
                        .build();
            }).collect(java.util.stream.Collectors.toList());

            // Sort by severity (Critical > High > Medium > Low > Info) then by count
            result.sort(java.util.Comparator
                    .<com.cyberlens.scan.dto.GroupedFindingDto, Integer>comparing(g -> getSeverityWeight(g.getSeverity()))
                    .reversed()
                    .thenComparing(java.util.Comparator.comparingInt(com.cyberlens.scan.dto.GroupedFindingDto::getCount).reversed()));

            return ResponseEntity.ok(result);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping("/{id}/findings/summary")
    public ResponseEntity<java.util.Map<String, Object>> getFindingsSummary(@PathVariable UUID id) {
        try {
            scanService.getScan(id);
            List<Finding> findings = findingRepository.findByScanId(id);

            java.util.Map<String, Long> severityCounts = findings.stream()
                    .collect(java.util.stream.Collectors.groupingBy(f -> f.getSeverity().name(), java.util.stream.Collectors.counting()));
            
            java.util.Map<String, Long> owaspCounts = findings.stream()
                    .collect(java.util.stream.Collectors.groupingBy(f -> f.getOwaspCategory() != null ? f.getOwaspCategory() : "Unmapped", java.util.stream.Collectors.counting()));

            java.util.Map<String, Long> statusCountsMap = findings.stream()
                    .collect(java.util.stream.Collectors.groupingBy(f -> f.getStatus().name(), java.util.stream.Collectors.counting()));

            List<java.util.Map<String, Object>> sevList = severityCounts.entrySet().stream()
                    .map(e -> java.util.Map.of("name", (Object)e.getKey(), "value", (Object)e.getValue()))
                    .collect(java.util.stream.Collectors.toList());

            List<java.util.Map<String, Object>> owaspList = owaspCounts.entrySet().stream()
                    .map(e -> java.util.Map.of("name", (Object)e.getKey(), "value", (Object)e.getValue()))
                    .collect(java.util.stream.Collectors.toList());

            List<java.util.Map<String, Object>> statusList = statusCountsMap.entrySet().stream()
                    .map(e -> java.util.Map.of("name", (Object)e.getKey(), "value", (Object)e.getValue()))
                    .collect(java.util.stream.Collectors.toList());

            return ResponseEntity.ok(java.util.Map.of(
                    "severityCounts", sevList,
                    "owaspCategoryCounts", owaspList,
                    "statusCounts", statusList
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

    private int getSeverityWeight(com.cyberlens.common.Severity severity) {
        if (severity == null) return 0;
        return switch (severity) {
            case CRITICAL -> 5;
            case HIGH -> 4;
            case MEDIUM -> 3;
            case LOW -> 2;
            case INFO -> 1;
        };
    }

    @PatchMapping("/{id}/findings/status")
    public ResponseEntity<Void> updateFindingStatus(
            @PathVariable UUID id,
            @RequestBody Map<String, String> request
    ) {
        try {
            scanService.getScan(id);
            String signature = request.get("signature");
            String statusStr = request.get("status");
            if (signature == null || statusStr == null) {
                return ResponseEntity.badRequest().build();
            }
            
            com.cyberlens.finding.FindingStatus status = com.cyberlens.finding.FindingStatus.valueOf(statusStr.toUpperCase());

            List<Finding> findings = findingRepository.findByScanId(id);
            List<Finding> toUpdate = findings.stream()
                    .filter(f -> com.cyberlens.finding.FindingSignature.computeSignature(f).equals(signature))
                    .collect(java.util.stream.Collectors.toList());

            if (toUpdate.isEmpty()) {
                return ResponseEntity.notFound().build();
            }

            for (Finding f : toUpdate) {
                f.setStatus(status);
            }
            findingRepository.saveAll(toUpdate);
            
            return ResponseEntity.ok().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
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
