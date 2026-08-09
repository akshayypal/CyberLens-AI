package com.cyberlens.scan;

import com.cyberlens.common.FindingSource;
import com.cyberlens.common.Severity;
import com.cyberlens.finding.Finding;
import com.cyberlens.scan.headers.HeaderCookieAnalyzer.CookieDetail;
import com.cyberlens.scan.headers.HeaderCookieAnalyzer.HeaderCookieResult;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class FindingsNormalizer {

    private final com.cyberlens.finding.OwaspMapper owaspMapper;

    public FindingsNormalizer(com.cyberlens.finding.OwaspMapper owaspMapper) {
        this.owaspMapper = owaspMapper;
    }

    public List<Finding> normalize(Scan scan, JsonNode zapAlerts, String sslGrade, HeaderCookieResult hcResult) {
        List<Finding> findings = new ArrayList<>();

        findings.addAll(normalizeZap(scan, zapAlerts));
        findings.addAll(normalizeSsl(scan, sslGrade));
        findings.addAll(normalizeHeadersAndCookies(scan, hcResult));

        return findings;
    }

    private List<Finding> normalizeZap(Scan scan, JsonNode zapAlerts) {
        List<Finding> findings = new ArrayList<>();
        if (zapAlerts != null && zapAlerts.path("alerts").isArray()) {
            for (JsonNode alert : zapAlerts.path("alerts")) {
                String name = alert.path("alert").asText();
                String risk = alert.path("risk").asText();
                String desc = alert.path("description").asText();
                String url = alert.path("url").asText("");
                String param = alert.path("param").asText("");
                
                String location = url;
                if (!param.isEmpty()) {
                    location += " (Param: " + param + ")";
                }
                if (location.isEmpty()) {
                    location = scan.getUrl();
                }
                
                Severity severity = mapZapRisk(risk, name);
                
                Finding finding = Finding.builder()
                        .scan(scan)
                        .source(FindingSource.ZAP)
                        .category(name)
                        .owaspCategory(owaspMapper.mapCategory(name))
                        .severity(severity)
                        .rawDetail(desc)
                        .location(location)
                        .build();
                findings.add(finding);
            }
        }
        return findings;
    }

    private Severity mapZapRisk(String risk, String name) {
        if (name != null && name.toLowerCase().contains("critical")) {
            return Severity.CRITICAL;
        }
        
        switch (risk.toLowerCase()) {
            case "high":
                return Severity.HIGH;
            case "medium":
                return Severity.MEDIUM;
            case "low":
                return Severity.LOW;
            case "informational":
            default:
                return Severity.INFO;
        }
    }

    private List<Finding> normalizeSsl(Scan scan, String sslGrade) {
        List<Finding> findings = new ArrayList<>();
        if (sslGrade != null && !sslGrade.startsWith("A")) {
            Severity severity = Severity.INFO;
            if (sslGrade.equals("F") || sslGrade.equals("T")) severity = Severity.CRITICAL;
            else if (sslGrade.equals("D") || sslGrade.equals("C")) severity = Severity.HIGH;
            else if (sslGrade.equals("B")) severity = Severity.MEDIUM;
            
            findings.add(Finding.builder()
                    .scan(scan)
                    .source(FindingSource.SSL)
                    .category("Insecure SSL Configuration")
                    .owaspCategory(owaspMapper.mapCategory("Insecure SSL Configuration"))
                    .severity(severity)
                    .rawDetail("SSL Labs grade: " + sslGrade)
                    .location(scan.getUrl())
                    .build());
        }
        return findings;
    }

    private List<Finding> normalizeHeadersAndCookies(Scan scan, HeaderCookieResult hcResult) {
        List<Finding> findings = new ArrayList<>();
        
        if (hcResult == null) return findings;

        if (hcResult.getError() != null) {
            findings.add(Finding.builder()
                    .scan(scan)
                    .source(FindingSource.HEADER)
                    .category("Scan Error")
                    .owaspCategory(owaspMapper.mapCategory("Scan Error"))
                    .severity(Severity.INFO)
                    .rawDetail(hcResult.getError())
                    .build());
        }

        for (String missingHeader : hcResult.getMissingHeaders()) {
            findings.add(Finding.builder()
                    .scan(scan)
                    .source(FindingSource.HEADER)
                    .category("Missing Security Header")
                    .owaspCategory(owaspMapper.mapCategory("Missing Security Header"))
                    .severity(Severity.LOW)
                    .rawDetail("Missing header: " + missingHeader)
                    .location(scan.getUrl())
                    .build());
        }

        for (CookieDetail cookie : hcResult.getCookieDetails()) {
            List<String> missingFlags = new ArrayList<>();
            if (!cookie.isSecure()) missingFlags.add("Secure");
            if (!cookie.isHttpOnly()) missingFlags.add("HttpOnly");
            if (!cookie.isSameSite()) missingFlags.add("SameSite");
            
            if (!missingFlags.isEmpty()) {
                findings.add(Finding.builder()
                        .scan(scan)
                        .source(FindingSource.COOKIE)
                        .category("Insecure Cookie Configuration")
                        .owaspCategory(owaspMapper.mapCategory("Insecure Cookie Configuration"))
                        .severity(Severity.LOW)
                        .rawDetail("Cookie '" + cookie.getName() + "' is missing attributes: " + String.join(", ", missingFlags))
                        .location(scan.getUrl())
                        .build());
            }
        }

        return findings;
    }
}
