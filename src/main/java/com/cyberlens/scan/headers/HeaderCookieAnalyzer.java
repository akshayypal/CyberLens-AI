package com.cyberlens.scan.headers;

import lombok.Builder;
import lombok.Data;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Component
public class HeaderCookieAnalyzer {

    private final HttpClient httpClient;

    public HeaderCookieAnalyzer() {
        this.httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(10))
                .followRedirects(HttpClient.Redirect.NORMAL)
                .build();
    }

    public HeaderCookieResult analyze(String url) {
        HeaderCookieResult result = new HeaderCookieResult();
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(new URI(url))
                    .GET()
                    .timeout(Duration.ofSeconds(15))
                    .build();

            HttpResponse<Void> response = httpClient.send(request, HttpResponse.BodyHandlers.discarding());
            Map<String, List<String>> headers = response.headers().map();

            // Check security headers
            checkHeader(headers, "content-security-policy", result.getMissingHeaders());
            checkHeader(headers, "strict-transport-security", result.getMissingHeaders());
            checkHeader(headers, "x-content-type-options", result.getMissingHeaders());
            checkHeader(headers, "referrer-policy", result.getMissingHeaders());

            // X-Frame-Options or CSP frame-ancestors
            boolean hasXFrame = headers.containsKey("x-frame-options");
            boolean hasFrameAncestors = headers.getOrDefault("content-security-policy", List.of())
                    .stream().anyMatch(h -> h.toLowerCase().contains("frame-ancestors"));
            if (!hasXFrame && !hasFrameAncestors) {
                result.getMissingHeaders().add("x-frame-options");
            }

            // Check cookies
            List<String> setCookies = headers.getOrDefault("set-cookie", new ArrayList<>());
            for (String cookieStr : setCookies) {
                String cookieName = cookieStr.split("=")[0].trim();
                String lowerCookie = cookieStr.toLowerCase();
                
                boolean isSecure = lowerCookie.contains("; secure");
                boolean isHttpOnly = lowerCookie.contains("; httponly");
                boolean isSameSite = lowerCookie.contains("; samesite");
                
                result.getCookieDetails().add(CookieDetail.builder()
                        .name(cookieName)
                        .secure(isSecure)
                        .httpOnly(isHttpOnly)
                        .sameSite(isSameSite)
                        .build());
            }

        } catch (Exception e) {
            // In case of error (e.g. host unreachable), we could log it or add an error finding
            result.setError("Failed to analyze headers/cookies: " + e.getMessage());
        }

        return result;
    }

    private void checkHeader(Map<String, List<String>> headers, String headerName, List<String> missingHeaders) {
        if (!headers.containsKey(headerName)) {
            missingHeaders.add(headerName);
        }
    }

    @Data
    public static class HeaderCookieResult {
        private List<String> missingHeaders = new ArrayList<>();
        private List<CookieDetail> cookieDetails = new ArrayList<>();
        private String error;
    }

    @Data
    @Builder
    public static class CookieDetail {
        private String name;
        private boolean secure;
        private boolean httpOnly;
        private boolean sameSite;
    }
}
