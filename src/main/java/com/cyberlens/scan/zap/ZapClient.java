package com.cyberlens.scan.zap;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class ZapClient {

    private final RestClient restClient;

    @SuppressWarnings("null")
    public ZapClient(@Value("${zap.api.url}") String zapApiUrl, RestClient.Builder restClientBuilder) {
        this.restClient = restClientBuilder.baseUrl(zapApiUrl).build();
    }

    public java.util.List<String> spiderScan(String url) {
        // Limit spider scope
        restClient.get().uri("/JSON/spider/action/setOptionMaxDepth/?Integer=2").retrieve().toBodilessEntity();
        restClient.get().uri("/JSON/spider/action/setOptionMaxChildren/?Integer=10").retrieve().toBodilessEntity();

        JsonNode startResponse = restClient.get()
                .uri(uriBuilder -> uriBuilder.path("/JSON/spider/action/scan/")
                        .queryParam("url", url).build())
                .retrieve()
                .body(JsonNode.class);

        if (startResponse == null) {
            throw new RuntimeException("Failed to start spider scan, response is null");
        }

        String scanId = startResponse.path("scan").asText();

        pollUntilComplete("/JSON/spider/view/status/", java.util.List.of(scanId), true);

        // Fetch discovered URLs
        JsonNode resultsResponse = restClient.get()
                .uri(uriBuilder -> uriBuilder.path("/JSON/spider/view/results/")
                        .queryParam("scanId", scanId).build())
                .retrieve()
                .body(JsonNode.class);

        java.util.List<String> discoveredUrls = new java.util.ArrayList<>();
        if (resultsResponse != null && resultsResponse.has("results")) {
            for (JsonNode node : resultsResponse.path("results")) {
                discoveredUrls.add(node.asText());
            }
        }
        return discoveredUrls;
    }

    public void activeScanUrls(java.util.List<String> urls, boolean domainVerified) {
        if (!domainVerified) {
            throw new IllegalStateException("Active scan cannot run against an unverified domain.");
        }

        // Limit attack strength to reduce scan time
        restClient.get().uri("/JSON/ascan/action/updateScanPolicy/?scanPolicyName=Default+Policy&attackStrength=LOW").retrieve().toBodilessEntity();

        java.util.List<String> scanIds = new java.util.ArrayList<>();
        
        for (String targetUrl : urls) {
            JsonNode startResponse = restClient.get()
                    .uri(uriBuilder -> uriBuilder.path("/JSON/ascan/action/scan/")
                            .queryParam("url", targetUrl)
                            .queryParam("recurse", "false").build())
                    .retrieve()
                    .body(JsonNode.class);

            if (startResponse != null && startResponse.has("scan")) {
                scanIds.add(startResponse.path("scan").asText());
            }
        }

        if (!scanIds.isEmpty()) {
            pollUntilComplete("/JSON/ascan/view/status/", scanIds, false);
        }
    }

    public JsonNode passiveResults(String url) {
        return restClient.get()
                .uri(uriBuilder -> uriBuilder.path("/JSON/core/view/alerts/")
                        .queryParam("baseurl", url).build())
                .retrieve()
                .body(JsonNode.class);
    }

    @SuppressWarnings("null")
    private void pollUntilComplete(String statusEndpoint, java.util.List<String> scanIds, boolean isSpider) {
        long startTime = System.currentTimeMillis();
        long timeoutMs = isSpider ? 30_000 : 300_000; // 30s for spider, 5m for active
        
        try {
            while (true) {
                if (System.currentTimeMillis() - startTime > timeoutMs) {
                    if (isSpider) {
                        for (String scanId : scanIds) {
                            restClient.get()
                                .uri(uriBuilder -> uriBuilder.path("/JSON/spider/action/stop/").queryParam("scanId", scanId).build())
                                .retrieve().toBodilessEntity();
                        }
                    }
                    break;
                }
                
                boolean allComplete = true;
                for (String scanId : scanIds) {
                    JsonNode statusResponse = restClient.get()
                            .uri(uriBuilder -> uriBuilder.path(statusEndpoint)
                                    .queryParam("scanId", scanId).build())
                            .retrieve()
                            .body(JsonNode.class);

                    if (statusResponse != null) {
                        int progress = statusResponse.path("status").asInt(0);
                        if (progress < 100) {
                            allComplete = false;
                        }
                    }
                }
                
                if (allComplete) {
                    break;
                }
                Thread.sleep(3000);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
