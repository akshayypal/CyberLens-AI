package com.cyberlens.score;

import com.cyberlens.finding.Finding;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Set;

/**
 * Scores security-header findings on a 0-20 scale.
 * 4 points each for the presence of five key headers:
 *   CSP, HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy
 *
 * A missing-header finding is matched by checking whether the rawDetail
 * contains the canonical header name (case-insensitive).
 */
@Component
public class HeaderScorer {

    private static final int POINTS_PER_HEADER = 4;

    private static final List<String> SCORED_HEADERS = List.of(
            "content-security-policy",
            "strict-transport-security",
            "x-content-type-options",
            "x-frame-options",
            "referrer-policy"
    );

    public int score(List<Finding> headerFindings) {
        if (headerFindings == null || headerFindings.isEmpty()) {
            // No findings means all headers are present -> max score
            return SCORED_HEADERS.size() * POINTS_PER_HEADER;
        }

        // Collect the names of headers that are missing (reported as findings)
        Set<String> missing = collectMissingHeaders(headerFindings);

        int present = 0;
        for (String header : SCORED_HEADERS) {
            if (!missing.contains(header)) {
                present++;
            }
        }

        return present * POINTS_PER_HEADER;
    }

    private Set<String> collectMissingHeaders(List<Finding> findings) {
        java.util.Set<String> missing = new java.util.HashSet<>();
        for (Finding f : findings) {
            String detail = f.getRawDetail();
            if (detail == null) continue;
            String lower = detail.toLowerCase();
            for (String header : SCORED_HEADERS) {
                if (lower.contains(header)) {
                    missing.add(header);
                }
            }
        }
        return missing;
    }
}
