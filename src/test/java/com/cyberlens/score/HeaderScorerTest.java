package com.cyberlens.score;

import com.cyberlens.common.FindingSource;
import com.cyberlens.common.Severity;
import com.cyberlens.finding.Finding;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * Unit tests for HeaderScorer.
 * Scored headers: CSP, HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy.
 * 4 pts each → max 20.  A missing-header finding is detected by rawDetail content.
 */
class HeaderScorerTest {

    private static final int MAX_SCORE = 20;

    private HeaderScorer scorer;

    @BeforeEach
    void setUp() {
        scorer = new HeaderScorer();
    }

    // -----------------------------------------------------------------------
    // Zero findings → max score (all headers present)
    // -----------------------------------------------------------------------
    @Test
    void noFindings_returnsMaxScore() {
        assertEquals(MAX_SCORE, scorer.score(Collections.emptyList()));
    }

    @Test
    void nullList_returnsMaxScore() {
        assertEquals(MAX_SCORE, scorer.score(null));
    }

    // -----------------------------------------------------------------------
    // All five headers missing → 0
    // -----------------------------------------------------------------------
    @Test
    void allHeadersMissing_returnsZero() {
        List<Finding> findings = List.of(
                missingHeader("Missing header: content-security-policy"),
                missingHeader("Missing header: strict-transport-security"),
                missingHeader("Missing header: x-content-type-options"),
                missingHeader("Missing header: x-frame-options"),
                missingHeader("Missing header: referrer-policy")
        );
        assertEquals(0, scorer.score(findings));
    }

    // -----------------------------------------------------------------------
    // Mixed — only CSP and HSTS missing → 3 headers present → 12 pts
    // -----------------------------------------------------------------------
    @Test
    void twoPresentThreeMissing_returns8pts() {
        List<Finding> findings = List.of(
                missingHeader("Missing header: content-security-policy"),
                missingHeader("Missing header: strict-transport-security"),
                missingHeader("Missing header: x-content-type-options")
        );
        // 2 present (x-frame-options, referrer-policy) → 2 * 4 = 8
        assertEquals(8, scorer.score(findings));
    }

    @Test
    void oneHeaderMissing_returnsSixteenPts() {
        List<Finding> findings = List.of(
                missingHeader("Missing header: x-frame-options")
        );
        // 4 present → 4 * 4 = 16
        assertEquals(16, scorer.score(findings));
    }

    // -----------------------------------------------------------------------
    // Synthetic exact scenario
    // CSP + HSTS present; X-Content-Type-Options, X-Frame-Options, Referrer-Policy missing
    // → 2 present → 8 pts
    // -----------------------------------------------------------------------
    @Test
    void syntheticScenario_twoPresent_eightPts() {
        List<Finding> findings = List.of(
                missingHeader("Missing header: x-content-type-options"),
                missingHeader("Missing header: x-frame-options"),
                missingHeader("Missing header: referrer-policy")
        );
        assertEquals(8, scorer.score(findings));
    }

    // -----------------------------------------------------------------------
    // Non-scored finding (e.g. cookie or ZAP) should not affect score
    // -----------------------------------------------------------------------
    @Test
    void irrelevantFindingDetail_doesNotReduceScore() {
        List<Finding> findings = List.of(
                Finding.builder()
                        .source(FindingSource.HEADER)
                        .category("Scan Error")
                        .severity(Severity.INFO)
                        .rawDetail("Connection timed out")
                        .build()
        );
        // No scored header names in rawDetail → all 5 counted as present
        assertEquals(MAX_SCORE, scorer.score(findings));
    }

    // -----------------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------------
    private Finding missingHeader(String rawDetail) {
        return Finding.builder()
                .source(FindingSource.HEADER)
                .category("Missing Security Header")
                .severity(Severity.LOW)
                .rawDetail(rawDetail)
                .build();
    }
}
