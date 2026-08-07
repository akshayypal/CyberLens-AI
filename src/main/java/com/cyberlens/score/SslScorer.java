package com.cyberlens.score;

import org.springframework.stereotype.Component;

/**
 * Maps an SSL Labs letter grade to a score on a 0-25 scale.
 * Grade mapping:
 *   A+ / A  -> 25
 *   A-      -> 22
 *   B       -> 15
 *   C       -> 8
 *   D / F / T -> 0
 *   null / unknown -> 0
 */
@Component
public class SslScorer {

    public int score(String grade) {
        if (grade == null || grade.isBlank()) {
            return 0;
        }
        return switch (grade.trim()) {
            case "A+", "A" -> 25;
            case "A-"      -> 22;
            case "B"       -> 15;
            case "C"       -> 8;
            default        -> 0; // D, F, T, or any unrecognised grade
        };
    }
}
