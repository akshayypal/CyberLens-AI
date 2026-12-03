package com.cyberlens.score;

import com.cyberlens.common.FindingSource;
import com.cyberlens.common.ScanStatus;
import com.cyberlens.common.Severity;
import com.cyberlens.finding.Finding;
import com.cyberlens.finding.FindingRepository;
import com.cyberlens.scan.Scan;
import com.cyberlens.scan.ScanRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.ZonedDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Integration-style test for ScoreAggregator using the exact synthetic scenario
 * described in the implementation notes (43 pts / grade D).
 *
 * Strategy: real scorers wired into a real ScoreAggregator; repositories are
 * mocked so the test runs without a database. This exercises the actual
 * aggregation path — including which findings are routed to which scorer —
 * catching any wiring bug that individual scorer unit tests cannot catch.
 *
 * The expected score (43) is NOT re-derived here; it is asserted against the
 * value returned by the real ScoreAggregator.computeAndPersist() call.
 */
@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class ScoreAggregatorIntegrationTest {

    // -----------------------------------------------------------------------
    // Real scorers — no mocks; they execute their full formula
    // -----------------------------------------------------------------------
    private final VulnerabilityScorer vulnerabilityScorer = new VulnerabilityScorer();
    private final SslScorer           sslScorer           = new SslScorer();
    private final HeaderScorer        headerScorer        = new HeaderScorer();
    private final CookieScorer        cookieScorer        = new CookieScorer();

    // -----------------------------------------------------------------------
    // Mocked repositories — no DB required
    // -----------------------------------------------------------------------
    @Mock private ScoreBreakdownRepository scoreBreakdownRepository;
    @Mock private FindingRepository         findingRepository;
    @Mock private ScanRepository            scanRepository;

    private ScoreAggregator aggregator;

    @BeforeEach
    void setUp() {
        aggregator = new ScoreAggregator(
                vulnerabilityScorer,
                sslScorer,
                headerScorer,
                cookieScorer,
                scoreBreakdownRepository,
                findingRepository,
                scanRepository
        );
    }

    // -----------------------------------------------------------------------
    // Synthetic scenario (from implementation notes)
    //
    // ZAP findings (source=ZAP):
    //   1 CRITICAL (-20), 1 HIGH (-10), 1 MEDIUM (-5), 1 LOW (-2), 1 INFO (0)
    //   Deduction = 37  →  vulnScore = max(0, 40-37) = 3
    //
    // SSL grade: "A-"  →  sslScore = 22
    //
    // Header findings (source=HEADER) — only CSP and HSTS are present:
    //   Missing: x-content-type-options, x-frame-options, referrer-policy
    //   Present: 2 of 5  →  headerScore = 2 × 4 = 8
    //
    // Cookie findings (source=COOKIE) — 2 cookies, both missing SameSite only:
    //   missingSecure=0, missingHttpOnly=0, missingSameSite=2
    //   Secure:   (2/2)*5 = 5.0
    //   HttpOnly: (2/2)*5 = 5.0
    //   SameSite: (0/2)*5 = 0.0  →  cookieScore = round(10.0) = 10
    //
    // Total = 3 + 22 + 8 + 10 = 43  →  letterGrade = "D"
    // -----------------------------------------------------------------------
    @Test
    void syntheticScenario_producesExact43PointsAndGradeD() {
        // --- Arrange: scan ---
        UUID scanId = UUID.randomUUID();
        Scan scan = Scan.builder()
                .url("https://example-synthetic.com")
                .status(ScanStatus.RUNNING)
                .submittedAt(ZonedDateTime.now())
                .domainVerified(false)
                .build();
        scan.setId(scanId); // Lombok @Setter; normally set by DB on persist

        // --- Arrange: ZAP findings ---
        List<Finding> zapFindings = List.of(
                zapFinding(Severity.CRITICAL),
                zapFinding(Severity.HIGH),
                zapFinding(Severity.MEDIUM),
                zapFinding(Severity.LOW),
                zapFinding(Severity.INFO)
        );

        // --- Arrange: Header findings — CSP and HSTS present; other three missing ---
        List<Finding> headerFindings = List.of(
                headerFinding("Missing header: x-content-type-options"),
                headerFinding("Missing header: x-frame-options"),
                headerFinding("Missing header: referrer-policy")
        );

        // --- Arrange: Cookie findings — 2 cookies, each missing SameSite only ---
        List<Finding> cookieFindings = List.of(
                cookieFinding("Cookie 'session' is missing attributes: SameSite"),
                cookieFinding("Cookie 'auth' is missing attributes: SameSite")
        );

        // All findings combined (as FindingRepository would return for this scan)
        List<Finding> allFindings = new java.util.ArrayList<>();
        allFindings.addAll(zapFindings);
        allFindings.addAll(headerFindings);
        allFindings.addAll(cookieFindings);

        when(scanRepository.findById(scanId)).thenReturn(Optional.of(scan));
        when(findingRepository.findByScanId(scanId)).thenReturn(allFindings);

        // scoreBreakdownRepository.save() must return the same object (Mockito default
        // returns null; we need the return value for potential further processing)
        when(scoreBreakdownRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(scanRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        // --- Act: call the real aggregation path ---
        ScoreBreakdown breakdown = aggregator.computeAndPersist(scan, "A-");

        // --- Assert: individual category scores ---
        assertEquals(3,  breakdown.getVulnerabilityScore(), "Vulnerability score");
        assertEquals(22, breakdown.getSslScore(),           "SSL score");
        assertEquals(8,  breakdown.getHeaderScore(),        "Header score");
        assertEquals(10, breakdown.getCookieScore(),        "Cookie score");

        // --- Assert: total via breakdown fields ---
        int computedTotal = breakdown.getVulnerabilityScore()
                + breakdown.getSslScore()
                + breakdown.getHeaderScore()
                + breakdown.getCookieScore();
        assertEquals(43, computedTotal, "Total score must be exactly 43");

        // --- Assert: overall_score written back to the scan ---
        assertEquals(43, scan.getOverallScore(), "scan.overallScore must be updated to 43");

        // --- Assert: ScoreResponse.letterGrade from the persisted breakdown ---
        ScoreResponse response = ScoreResponse.from(breakdown);
        assertEquals(43, response.totalScore(),   "ScoreResponse totalScore");
        assertEquals("D", response.letterGrade(), "ScoreResponse letterGrade");

        // --- Assert: persistence calls actually happened ---
        ArgumentCaptor<ScoreBreakdown> bdCaptor = ArgumentCaptor.forClass(ScoreBreakdown.class);
        verify(scoreBreakdownRepository, times(1)).save(bdCaptor.capture());
        assertEquals(43,
                bdCaptor.getValue().getVulnerabilityScore()
                        + bdCaptor.getValue().getSslScore()
                        + bdCaptor.getValue().getHeaderScore()
                        + bdCaptor.getValue().getCookieScore(),
                "Persisted breakdown must also sum to 43");

        verify(scanRepository, times(1)).save(scan);
    }

    // -----------------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------------
    private Finding zapFinding(Severity severity) {
        return Finding.builder()
                .source(FindingSource.ZAP)
                .category("ZAP-Finding")
                .severity(severity)
                .rawDetail("ZAP finding: " + severity)
                .build();
    }

    private Finding headerFinding(String rawDetail) {
        return Finding.builder()
                .source(FindingSource.HEADER)
                .category("Missing Security Header")
                .severity(Severity.LOW)
                .rawDetail(rawDetail)
                .build();
    }

    private Finding cookieFinding(String rawDetail) {
        return Finding.builder()
                .source(FindingSource.COOKIE)
                .category("Insecure Cookie")
                .severity(Severity.LOW)
                .rawDetail(rawDetail)
                .build();
    }
}
