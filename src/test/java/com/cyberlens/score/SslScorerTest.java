package com.cyberlens.score;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * Unit tests for SslScorer.
 * Grade mapping: A+/A→25, A-→22, B→15, C→8, D/F/T/unknown→0.
 */
class SslScorerTest {

    private SslScorer scorer;

    @BeforeEach
    void setUp() {
        scorer = new SslScorer();
    }

    // -----------------------------------------------------------------------
    // Null / blank → 0 (no SSL data)
    // -----------------------------------------------------------------------
    @Test
    void nullGrade_returnsZero() {
        assertEquals(0, scorer.score(null));
    }

    @Test
    void blankGrade_returnsZero() {
        assertEquals(0, scorer.score("  "));
    }

    // -----------------------------------------------------------------------
    // Grade boundary mappings
    // -----------------------------------------------------------------------
    @ParameterizedTest(name = "grade=\"{0}\" → {1}")
    @CsvSource({
            "A+, 25",
            "A,  25",
            "A-, 22",
            "B,  15",
            "C,   8",
            "D,   0",
            "F,   0",
            "T,   0"
    })
    void gradeMappings(String grade, int expected) {
        assertEquals(expected, scorer.score(grade));
    }

    // -----------------------------------------------------------------------
    // A- vs B boundary — critical for scoring accuracy
    // -----------------------------------------------------------------------
    @Test
    void aMinus_is22_notB() {
        assertEquals(22, scorer.score("A-"));
    }

    @Test
    void bGrade_is15_notAMinus() {
        assertEquals(15, scorer.score("B"));
    }

    // -----------------------------------------------------------------------
    // Unknown grade → 0
    // -----------------------------------------------------------------------
    @Test
    void unknownGrade_returnsZero() {
        assertEquals(0, scorer.score("X"));
    }

    // -----------------------------------------------------------------------
    // Whitespace trimming
    // -----------------------------------------------------------------------
    @Test
    void gradeWithLeadingSpace_isTrimmed() {
        assertEquals(25, scorer.score(" A"));
    }
}
