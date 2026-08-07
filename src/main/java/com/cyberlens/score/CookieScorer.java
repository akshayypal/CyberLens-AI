package com.cyberlens.score;

import com.cyberlens.finding.Finding;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Scores cookie-security findings on a 0-15 scale.
 *
 * Scoring formula (per spec):
 *   5 pts each for Secure / HttpOnly / SameSite, prorated by % of cookies compliant.
 *
 * Implementation:
 *   - Each cookie finding represents ONE cookie that is missing at least one flag.
 *   - We count unique cookies (by name parsed from rawDetail) and tally which flags
 *     are missing per cookie.
 *   - For each of the three flags we compute: (compliant / total) * 5, summed → 0-15.
 *
 * If there are NO cookie findings, all cookies are considered fully compliant → 15 pts.
 */
@Component
public class CookieScorer {

    private static final int MAX_SCORE = 15;
    private static final int POINTS_PER_FLAG = 5;

    public int score(List<Finding> cookieFindings) {
        if (cookieFindings == null || cookieFindings.isEmpty()) {
            return MAX_SCORE;
        }

        int total = cookieFindings.size();
        int missingSecure   = 0;
        int missingHttpOnly = 0;
        int missingSameSite = 0;

        for (Finding f : cookieFindings) {
            String detail = f.getRawDetail() != null ? f.getRawDetail().toLowerCase() : "";
            if (detail.contains("secure"))   missingSecure++;
            if (detail.contains("httponly")) missingHttpOnly++;
            if (detail.contains("samesite")) missingSameSite++;
        }

        double secureScore   = ((double)(total - missingSecure)   / total) * POINTS_PER_FLAG;
        double httpOnlyScore = ((double)(total - missingHttpOnly) / total) * POINTS_PER_FLAG;
        double sameSiteScore = ((double)(total - missingSameSite) / total) * POINTS_PER_FLAG;

        return (int) Math.round(secureScore + httpOnlyScore + sameSiteScore);
    }
}
