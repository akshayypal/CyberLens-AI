package com.cyberlens.score;

/**
 * API response DTO for GET /api/scans/{id}/score.
 * Carries all four category scores, the total, and a derived letter grade.
 */
public record ScoreResponse(
        int vulnerabilityScore,
        int sslScore,
        int headerScore,
        int cookieScore,
        int totalScore,
        String letterGrade
) {

    /**
     * Maps a numeric total (0-100) to a letter grade.
     * 90-100 -> A, 75-89 -> B, 50-74 -> C, below 50 -> D/F
     */
    public static String toLetterGrade(int total) {
        if (total >= 90) return "A";
        if (total >= 75) return "B";
        if (total >= 50) return "C";
        if (total >= 25) return "D";
        return "F";
    }

    public static ScoreResponse from(ScoreBreakdown bd) {
        int vuln   = bd.getVulnerabilityScore() != null ? bd.getVulnerabilityScore() : 0;
        int ssl    = bd.getSslScore()           != null ? bd.getSslScore()           : 0;
        int header = bd.getHeaderScore()        != null ? bd.getHeaderScore()        : 0;
        int cookie = bd.getCookieScore()        != null ? bd.getCookieScore()        : 0;
        int total  = vuln + ssl + header + cookie;
        return new ScoreResponse(vuln, ssl, header, cookie, total, toLetterGrade(total));
    }
}
