package com.cyberlens.finding;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.Map;

@Slf4j
@Component
public class OwaspMapper {

    private static final Map<String, String> MAPPING = new HashMap<>();

    static {
        // A01:2021-Broken Access Control
        MAPPING.put("absence of anti-csrf tokens", "A01:2021-Broken Access Control");
        MAPPING.put("path traversal", "A01:2021-Broken Access Control");

        // A02:2021-Cryptographic Failures
        MAPPING.put("insecure ssl configuration", "A02:2021-Cryptographic Failures");

        // A03:2021-Injection
        MAPPING.put("user controllable html element attribute (potential xss)", "A03:2021-Injection");
        MAPPING.put("sql injection", "A03:2021-Injection");

        // A05:2021-Security Misconfiguration
        MAPPING.put("x-content-type-options header missing", "A05:2021-Security Misconfiguration");
        MAPPING.put("content security policy (csp) header not set", "A05:2021-Security Misconfiguration");
        MAPPING.put("missing anti-clickjacking header", "A05:2021-Security Misconfiguration");
        MAPPING.put("charset mismatch (header versus meta content-type charset)", "A05:2021-Security Misconfiguration");
        MAPPING.put("re-examine cache-control directives", "A05:2021-Security Misconfiguration");
        MAPPING.put("missing security header", "A05:2021-Security Misconfiguration");
        MAPPING.put("retrieved from cache", "A05:2021-Security Misconfiguration");
        MAPPING.put("in page banner information leak", "A05:2021-Security Misconfiguration");
        MAPPING.put("information disclosure - debug error messages", "A05:2021-Security Misconfiguration");
        MAPPING.put("application error disclosure", "A05:2021-Security Misconfiguration");
        MAPPING.put("timestamp disclosure - unix", "A05:2021-Security Misconfiguration");
        MAPPING.put("modern web application", "A05:2021-Security Misconfiguration");

        // A07:2021-Identification and Authentication Failures
        MAPPING.put("referer exposes session id", "A07:2021-Identification and Authentication Failures");
        MAPPING.put("session id in url rewrite", "A07:2021-Identification and Authentication Failures");
        MAPPING.put("session management response identified", "A07:2021-Identification and Authentication Failures");
        MAPPING.put("cookie without samesite attribute", "A07:2021-Identification and Authentication Failures");
        MAPPING.put("cookie without secure flag", "A07:2021-Identification and Authentication Failures");
        MAPPING.put("insecure cookie", "A07:2021-Identification and Authentication Failures");
        MAPPING.put("authentication request identified", "A07:2021-Identification and Authentication Failures");
        
        // Ignore scan errors explicitly without warning
        MAPPING.put("scan error", "Unmapped");
    }

    public String mapCategory(String category) {
        if (category == null) return "Unmapped";
        String normalized = category.trim().toLowerCase();
        String result = MAPPING.get(normalized);
        if (result == null) {
            log.warn("Unmapped finding category encountered: '{}'", category);
            return "Unmapped";
        }
        return result;
    }
}
