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
 * Unit tests for CookieScorer.
 * Formula: 5 pts each for Secure/HttpOnly/SameSite, prorated by % of cookies compliant.
 * No findings → max 15.
 */
class CookieScorerTest {

    private static final int MAX_SCORE = 15;

    private CookieScorer scorer;

    @BeforeEach
    void setUp() {
        scorer = new CookieScorer();
    }

    // -----------------------------------------------------------------------
    // Zero findings → max score (all cookies fully compliant)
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
    // All cookies missing all three flags → 0 pts
    // -----------------------------------------------------------------------
    @Test
    void allCookiesMissingAllFlags_returnsZero() {
        List<Finding> findings = List.of(
                cookieFinding("Cookie 'session' is missing attributes: Secure, HttpOnly, SameSite"),
                cookieFinding("Cookie 'auth' is missing attributes: Secure, HttpOnly, SameSite")
        );
        // 0% compliant for each flag → 0 + 0 + 0 = 0
        assertEquals(0, scorer.score(findings));
    }

    // -----------------------------------------------------------------------
    // All cookies compliant (finding with no flag names in rawDetail) → 15
    // -----------------------------------------------------------------------
    @Test
    void findingWithNoFlagNames_treatedAsFullyCompliant() {
        // rawDetail doesn't mention secure/httponly/samesite
        List<Finding> findings = List.of(
                cookieFinding("Cookie 'tracker' has some other issue")
        );
        // 1 finding, 0 missing each flag → (1/1)*5 + (1/1)*5 + (1/1)*5 = 15
        assertEquals(MAX_SCORE, scorer.score(findings));
    }

    // -----------------------------------------------------------------------
    // Mixed: 2 cookies, 1 missing Secure only
    // → Secure: 1 missing out of 2 → (1/2)*5 = 2.5
    //   HttpOnly: 0 missing → (2/2)*5 = 5
    //   SameSite: 0 missing → (2/2)*5 = 5
    //   Total = 12.5 → rounds to 13
    // -----------------------------------------------------------------------
    @Test
    void mixed_oneOutOfTwoMissingSecure_returns13() {
        List<Finding> findings = List.of(
                cookieFinding("Cookie 'session' is missing attributes: Secure"),
                cookieFinding("Cookie 'auth' has some other issue")
        );
        assertEquals(13, scorer.score(findings));
    }

    // -----------------------------------------------------------------------
    // 3 cookies, all missing HttpOnly only
    // → Secure: 0 missing → 5
    //   HttpOnly: 3 missing → 0
    //   SameSite: 0 missing → 5
    //   Total = 10
    // -----------------------------------------------------------------------
    @Test
    void allCookiesMissingHttpOnlyOnly_returns10() {
        List<Finding> findings = List.of(
                cookieFinding("Cookie 'a' is missing attributes: HttpOnly"),
                cookieFinding("Cookie 'b' is missing attributes: HttpOnly"),
                cookieFinding("Cookie 'c' is missing attributes: HttpOnly")
        );
        assertEquals(10, scorer.score(findings));
    }

    // -----------------------------------------------------------------------
    // Synthetic hand-calculated scenario:
    // 4 cookies:
    //   - 2 missing Secure
    //   - 1 missing HttpOnly
    //   - 4 missing SameSite
    // Secure:   (2/4)*5 = 2.5  → contributes 2.5
    // HttpOnly: (3/4)*5 = 3.75 → contributes 3.75
    // SameSite: (0/4)*5 = 0    → contributes 0
    // Total = 6.25 → rounds to 6
    // -----------------------------------------------------------------------
    @Test
    void syntheticScenario_exactExpectedScore() {
        List<Finding> findings = List.of(
                cookieFinding("Cookie 'a' is missing attributes: Secure, SameSite"),
                cookieFinding("Cookie 'b' is missing attributes: Secure, SameSite"),
                cookieFinding("Cookie 'c' is missing attributes: HttpOnly, SameSite"),
                cookieFinding("Cookie 'd' is missing attributes: SameSite")
        );
        assertEquals(6, scorer.score(findings));
    }

    // -----------------------------------------------------------------------
    // Case-insensitivity of flag detection
    // -----------------------------------------------------------------------
    @Test
    void uppercaseFlagNames_detected() {
        List<Finding> findings = List.of(
                cookieFinding("Cookie 'x' is missing attributes: SECURE, HTTPONLY, SAMESITE")
        );
        // All flags missing → 0
        assertEquals(0, scorer.score(findings));
    }

    // -----------------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------------
    private Finding cookieFinding(String rawDetail) {
        return Finding.builder()
                .source(FindingSource.COOKIE)
                .category("Insecure Cookie")
                .severity(Severity.LOW)
                .rawDetail(rawDetail)
                .build();
    }
}
