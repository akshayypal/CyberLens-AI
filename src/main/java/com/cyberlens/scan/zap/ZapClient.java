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

    public void spiderScan(String url) {
        JsonNode startResponse = restClient.get()
                .uri(uriBuilder -> uriBuilder.path("/JSON/spider/action/scan/")
                        .queryParam("url", url).build())
                .retrieve()
                .body(JsonNode.class);

        if (startResponse == null) {
            throw new RuntimeException("Failed to start spider scan, response is null");
        }

        String scanId = startResponse.path("scan").asText();

        pollUntilComplete("/JSON/spider/view/status/", scanId, true);
    }

    public void activeScan(String url, boolean domainVerified) {
        if (!domainVerified) {
            throw new IllegalStateException("Active scan cannot run against an unverified domain.");
        }

        JsonNode startResponse = restClient.get()
                .uri(uriBuilder -> uriBuilder.path("/JSON/ascan/action/scan/")
                        .queryParam("url", url).build())
                .retrieve()
                .body(JsonNode.class);

        if (startResponse == null) {
            throw new RuntimeException("Failed to start active scan, response is null");
        }

        String scanId = startResponse.path("scan").asText();

        pollUntilComplete("/JSON/ascan/view/status/", scanId, false);
    }

    public JsonNode passiveResults(String url) {
        return restClient.get()
                .uri(uriBuilder -> uriBuilder.path("/JSON/core/view/alerts/")
                        .queryParam("baseurl", url).build())
                .retrieve()
                .body(JsonNode.class);
    }

    @SuppressWarnings("null")
    private void pollUntilComplete(String statusEndpoint, String scanId, boolean isSpider) {
        long startTime = System.currentTimeMillis();
        long timeoutMs = isSpider ? 30_000 : 300_000; // 30s for spider, 5m for active
        
        try {
            while (true) {
                if (System.currentTimeMillis() - startTime > timeoutMs) {
                    if (isSpider) {
                        restClient.get()
                            .uri(uriBuilder -> uriBuilder.path("/JSON/spider/action/stop/").queryParam("scanId", scanId).build())
                            .retrieve().toBodilessEntity();
                    }
                    break;
                }
                
                JsonNode statusResponse = restClient.get()
                        .uri(uriBuilder -> uriBuilder.path(statusEndpoint)
                                .queryParam("scanId", scanId).build())
                        .retrieve()
                        .body(JsonNode.class);

                if (statusResponse != null) {
                    int progress = statusResponse.path("status").asInt(0);
                    if (progress >= 100) {
                        break;
                    }
                }
                Thread.sleep(3000);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }
}
