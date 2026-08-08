package com.cyberlens.score;

import com.cyberlens.common.FindingSource;
import com.cyberlens.finding.Finding;
import com.cyberlens.finding.FindingRepository;
import com.cyberlens.scan.Scan;
import com.cyberlens.scan.ScanRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Orchestrates all four scorers, sums the total, persists a ScoreBreakdown
 * row, and writes overall_score back to the Scan entity.
 */
@Service
@RequiredArgsConstructor
@Slf4j
public class ScoreAggregator {

    private final VulnerabilityScorer vulnerabilityScorer;
    private final SslScorer           sslScorer;
    private final HeaderScorer        headerScorer;
    private final CookieScorer        cookieScorer;
    private final ScoreBreakdownRepository scoreBreakdownRepository;
    private final FindingRepository   findingRepository;
    private final ScanRepository      scanRepository;

    @Transactional
    @SuppressWarnings("null")
    public ScoreBreakdown computeAndPersist(Scan detachedScan, String sslGrade) {
        UUID scanId = detachedScan.getId();
        
        // Re-fetch scan to ensure it is managed within this transaction
        Scan scan = scanRepository.findById(scanId)
                .orElseThrow(() -> new IllegalStateException("Scan not found: " + scanId));

        List<Finding> allFindings = findingRepository.findByScanId(scanId);

        List<Finding> zapFindings    = filter(allFindings, FindingSource.ZAP);
        List<Finding> headerFindings = filter(allFindings, FindingSource.HEADER);
        List<Finding> cookieFindings = filter(allFindings, FindingSource.COOKIE);

        int vulnScore   = vulnerabilityScorer.score(zapFindings);
        int sslScore    = sslScorer.score(sslGrade);
        int headerScore = headerScorer.score(headerFindings);
        int cookieScore = cookieScorer.score(cookieFindings);
        int total       = vulnScore + sslScore + headerScore + cookieScore;

        log.info("Scores for scan {}: vuln={}, ssl={}, headers={}, cookies={}, total={}",
                scanId, vulnScore, sslScore, headerScore, cookieScore, total);

        ScoreBreakdown breakdown = ScoreBreakdown.builder()
                .scan(scan)
                .vulnerabilityScore(vulnScore)
                .sslScore(sslScore)
                .headerScore(headerScore)
                .cookieScore(cookieScore)
                .build();

        scoreBreakdownRepository.save(breakdown);

        scan.setOverallScore(total);
        scanRepository.save(scan);

        // Update the detached instance so the caller (ScanOrchestrator) doesn't overwrite it with null
        detachedScan.setOverallScore(total);

        return breakdown;
    }

    private List<Finding> filter(List<Finding> findings, FindingSource source) {
        return findings.stream()
                .filter(f -> source == f.getSource())
                .collect(Collectors.toList());
    }
}
