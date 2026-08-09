package com.cyberlens.finding;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.stream.Collectors;

public class FindingSignature {

    public static String computeSignature(Finding finding) {
        String source   = finding.getSource()   != null ? finding.getSource().name()   : "UNKNOWN";
        String category = finding.getCategory() != null ? finding.getCategory()        : "";
        String severity = finding.getSeverity() != null ? finding.getSeverity().name() : "UNKNOWN";
        String normKey  = computeNormalizedKey(finding);

        String input = source + "|" + category + "|" + severity + "|" + normKey;
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is required but not available", e);
        }
    }

    /**
     * Extracts a normalised, scan-stable key from the finding's rawDetail.
     *
     * HEADER → the header name ("x-frame-options")
     * COOKIE → sorted missing attribute names ("httponly,samesite")
     * ZAP/SSL → "" (category + severity is sufficient)
     */
    private static String computeNormalizedKey(Finding finding) {
        if (finding.getSource() == null) return "";
        return switch (finding.getSource()) {
            case HEADER -> extractHeaderName(finding.getRawDetail());
            case COOKIE -> extractMissingFlags(finding.getRawDetail());
            default     -> "";
        };
    }

    /** Extracts "x-frame-options" from "Missing header: x-frame-options" */
    private static String extractHeaderName(String rawDetail) {
        if (rawDetail == null) return "";
        String lower = rawDetail.toLowerCase();
        int idx = lower.indexOf("missing header:");
        if (idx >= 0) {
            return lower.substring(idx + "missing header:".length()).trim();
        }
        return lower.trim();
    }

    /**
     * Extracts sorted flag names from
     * "Cookie 'name' is missing attributes: Secure, HttpOnly"
     * → "httponly,secure"
     */
    @SuppressWarnings("null")
    private static String extractMissingFlags(String rawDetail) {
        if (rawDetail == null) return "";
        String lower = rawDetail.toLowerCase();
        int idx = lower.indexOf("missing attributes:");
        if (idx >= 0) {
            String flags = rawDetail.substring(idx + "missing attributes:".length()).trim();
            return Arrays.stream(flags.split(","))
                    .map(String::trim)
                    .map(String::toLowerCase)
                    .sorted()
                    .collect(Collectors.joining(","));
        }
        return "";
    }
}
