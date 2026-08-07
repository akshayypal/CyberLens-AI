package com.cyberlens.ai;

import com.cyberlens.common.FindingSource;
import com.cyberlens.finding.Finding;

/**
 * Builds the system + user prompt pair for an AI explanation request.
 *
 * All prompts are deliberately framed for a developer with limited security
 * background — plain language, no jargon, concrete fixes.  The system prompt
 * enforces a strict JSON output schema so the response can be parsed reliably.
 *
 * Prompts are per-finding-category to give the model enough context to produce
 * genuinely useful, specific guidance rather than generic boilerplate.
 */
public final class PromptTemplates {

    private PromptTemplates() {}

    // -----------------------------------------------------------------
    // Common system prompt (same for all categories)
    // -----------------------------------------------------------------
    static final String SYSTEM_PROMPT =
            "You are a security advisor helping developers understand and fix security " +
            "vulnerabilities in their web applications. The developers you help have " +
            "limited security knowledge, so you must avoid jargon and be very practical.\n\n" +
            "Respond ONLY with valid JSON in this exact format — no markdown, no extra text:\n" +
            "{\"explanation\": \"<2-3 plain-English sentences explaining the issue and why it matters>\", " +
            "\"remediation\": \"<A concrete, step-by-step fix the developer can implement today>\"}";

    /**
     * Builds a prompt pair for the given finding.
     */
    public static PromptPair buildPrompt(Finding finding) {
        String userPrompt = buildUserPrompt(finding);
        return new PromptPair(SYSTEM_PROMPT, userPrompt);
    }

    private static String buildUserPrompt(Finding finding) {
        FindingSource source = finding.getSource();
        String category = finding.getCategory() != null ? finding.getCategory() : "Unknown";
        String rawDetail = finding.getRawDetail() != null ? finding.getRawDetail() : "";
        String severity = finding.getSeverity() != null ? finding.getSeverity().name() : "UNKNOWN";

        return switch (source) {
            case HEADER -> buildHeaderPrompt(category, rawDetail);
            case COOKIE -> buildCookiePrompt(rawDetail);
            case SSL    -> buildSslPrompt(rawDetail);
            case ZAP    -> buildZapPrompt(category, severity, rawDetail);
        };
    }

    // -----------------------------------------------------------------
    // HEADER prompts
    // -----------------------------------------------------------------
    private static String buildHeaderPrompt(String category, String rawDetail) {
        String headerName = extractHeaderName(rawDetail);
        return switch (headerName) {
            case "content-security-policy" ->
                    "The Content-Security-Policy (CSP) HTTP response header is missing from this web application. " +
                    "CSP is a " + category.toLowerCase() + " with severity LOW. " +
                    "Without CSP, browsers have no instructions on which scripts, styles, and resources are trusted, " +
                    "making XSS attacks much easier to exploit.";

            case "strict-transport-security" ->
                    "The Strict-Transport-Security (HSTS) HTTP response header is missing. " +
                    "This is a " + category.toLowerCase() + " with severity LOW. " +
                    "Without HSTS, browsers may connect over plain HTTP even if the server supports HTTPS, " +
                    "exposing users to network eavesdropping and downgrade attacks.";

            case "x-content-type-options" ->
                    "The X-Content-Type-Options response header is missing. " +
                    "This is a " + category.toLowerCase() + " with severity LOW. " +
                    "Without it, browsers may 'sniff' the content type of responses, which can be exploited to " +
                    "run scripts from files that were uploaded as innocent content like images.";

            case "x-frame-options" ->
                    "The X-Frame-Options response header is missing. " +
                    "This is a " + category.toLowerCase() + " with severity LOW. " +
                    "Without it, your pages can be embedded inside iframes on other sites, enabling clickjacking attacks " +
                    "where users are tricked into clicking buttons they cannot see.";

            case "referrer-policy" ->
                    "The Referrer-Policy response header is missing. " +
                    "This is a " + category.toLowerCase() + " with severity LOW. " +
                    "Without it, the browser sends your full page URLs to every external site users navigate to, " +
                    "which can leak sensitive URL parameters (like session tokens or user IDs).";

            default ->
                    "A security response header is missing from this web application: '" + headerName + "'. " +
                    "Security headers instruct the browser how to behave safely. " +
                    "Raw finding: " + rawDetail;
        };
    }

    // -----------------------------------------------------------------
    // COOKIE prompts
    // -----------------------------------------------------------------
    private static String buildCookiePrompt(String rawDetail) {
        String missingFlagsSection = "";
        int idx = rawDetail.toLowerCase().indexOf("missing attributes:");
        if (idx >= 0) {
            missingFlagsSection = rawDetail.substring(idx + "missing attributes:".length()).trim();
        }

        boolean missingSecure   = missingFlagsSection.toLowerCase().contains("secure");
        boolean missingHttpOnly = missingFlagsSection.toLowerCase().contains("httponly");
        boolean missingSameSite = missingFlagsSection.toLowerCase().contains("samesite");

        StringBuilder sb = new StringBuilder();
        sb.append("An HTTP cookie is missing important security flags. ");

        if (missingSecure) {
            sb.append("The 'Secure' flag is missing — this means the cookie is sent over plain HTTP connections, " +
                      "where anyone on the same network can read it. ");
        }
        if (missingHttpOnly) {
            sb.append("The 'HttpOnly' flag is missing — this means JavaScript running in the page can read the cookie, " +
                      "making it vulnerable to theft if any XSS vulnerability exists. ");
        }
        if (missingSameSite) {
            sb.append("The 'SameSite' flag is missing — this means the cookie is sent with cross-site requests, " +
                      "which enables Cross-Site Request Forgery (CSRF) attacks. ");
        }

        sb.append("Raw finding: ").append(rawDetail);
        return sb.toString();
    }

    // -----------------------------------------------------------------
    // SSL prompts
    // -----------------------------------------------------------------
    private static String buildSslPrompt(String rawDetail) {
        String grade = extractSslGrade(rawDetail);
        return switch (grade) {
            case "B" ->
                    "The SSL/TLS configuration of this server received a grade of 'B' from SSL Labs. " +
                    "This means the configuration is generally acceptable but has some weaknesses — for example, " +
                    "support for older TLS versions (TLS 1.0/1.1) or weaker cipher suites that a modern server " +
                    "should not offer.";

            case "C" ->
                    "The SSL/TLS configuration received a grade of 'C' from SSL Labs. " +
                    "This means there are significant weaknesses in the encryption configuration that could expose " +
                    "user data to interception by sophisticated attackers. Common causes include weak cipher suites " +
                    "or missing security features like HSTS.";

            case "D" ->
                    "The SSL/TLS configuration received a grade of 'D' from SSL Labs. " +
                    "This is a serious misconfiguration — attackers may be able to intercept or tamper with the " +
                    "encrypted traffic between your server and users. Immediate attention is required.";

            case "F", "T" ->
                    "The SSL/TLS configuration received a failing grade ('" + grade + "') from SSL Labs. " +
                    "This is a critical security failure — either the certificate is not trusted, the server uses " +
                    "broken encryption (like SSL 3.0 or RC4), or the certificate is expired. Users' connections " +
                    "are not secure. This must be fixed immediately.";

            default ->
                    "The SSL/TLS configuration has issues. " +
                    "Raw finding: " + rawDetail;
        };
    }

    // -----------------------------------------------------------------
    // ZAP / generic vulnerability prompts
    // -----------------------------------------------------------------
    private static String buildZapPrompt(String category, String severity, String rawDetail) {
        // Category-specific prompts for common ZAP finding types
        String lowerCategory = category.toLowerCase();

        if (lowerCategory.contains("sql injection")) {
            return "A SQL Injection vulnerability was detected (severity: " + severity + "). " +
                   "SQL Injection means an attacker can manipulate your database queries by inserting " +
                   "malicious SQL code through user inputs. This can expose, modify, or delete your entire " +
                   "database, including user passwords and private data. Raw details: " + rawDetail;
        }

        if (lowerCategory.contains("cross site scripting") || lowerCategory.contains("xss")) {
            return "A Cross-Site Scripting (XSS) vulnerability was detected (severity: " + severity + "). " +
                   "XSS means an attacker can inject malicious JavaScript into your pages that runs in other " +
                   "users' browsers. This can steal session cookies, redirect users to fake sites, or " +
                   "perform actions on their behalf. Raw details: " + rawDetail;
        }

        if (lowerCategory.contains("path traversal") || lowerCategory.contains("directory traversal")) {
            return "A Path Traversal vulnerability was detected (severity: " + severity + "). " +
                   "This means an attacker can manipulate file paths in requests to read files outside your " +
                   "application's intended directory — potentially accessing sensitive server configuration " +
                   "files, passwords, or private data. Raw details: " + rawDetail;
        }

        if (lowerCategory.contains("csrf") || lowerCategory.contains("cross-site request forgery")) {
            return "A Cross-Site Request Forgery (CSRF) vulnerability was detected (severity: " + severity + "). " +
                   "CSRF tricks a logged-in user's browser into making requests to your application without " +
                   "their knowledge — for example, changing their password or making a purchase. " +
                   "Raw details: " + rawDetail;
        }

        if (lowerCategory.contains("open redirect")) {
            return "An Open Redirect vulnerability was detected (severity: " + severity + "). " +
                   "This means your application can be used to redirect users to arbitrary external URLs, " +
                   "making phishing attacks much more convincing because they start from your trusted domain. " +
                   "Raw details: " + rawDetail;
        }

        if (lowerCategory.contains("server side request forgery") || lowerCategory.contains("ssrf")) {
            return "A Server-Side Request Forgery (SSRF) vulnerability was detected (severity: " + severity + "). " +
                   "This means an attacker can make your server send requests to internal systems it shouldn't " +
                   "be able to reach — such as cloud metadata services or internal databases. " +
                   "Raw details: " + rawDetail;
        }

        // Generic fallback for unrecognised ZAP categories
        return "A security vulnerability was detected by the automated scanner (category: '" + category + "', " +
               "severity: " + severity + "). " +
               "This means there is a weakness in the application that could be exploited by an attacker. " +
               "Raw details: " + rawDetail;
    }

    // -----------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------
    static String extractHeaderName(String rawDetail) {
        if (rawDetail == null) return "";
        String lower = rawDetail.toLowerCase();
        int idx = lower.indexOf("missing header:");
        if (idx >= 0) {
            return lower.substring(idx + "missing header:".length()).trim();
        }
        return lower.trim();
    }

    static String extractSslGrade(String rawDetail) {
        if (rawDetail == null) return "";
        // rawDetail format: "SSL Labs grade: B"
        int idx = rawDetail.lastIndexOf(":");
        if (idx >= 0) {
            return rawDetail.substring(idx + 1).trim();
        }
        return "";
    }

    /**
     * Pair of (systemPrompt, userPrompt) ready to be sent to the AI model.
     */
    public record PromptPair(String systemPrompt, String userPrompt) {}
}
