package com.cyberlens.scan.ssl;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import lombok.extern.slf4j.Slf4j;

import java.net.URI;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Objects;
import java.util.Optional;

@Component
@Slf4j
public class SslLabsClient {

    private final SslCacheRepository cacheRepository;
    private final RestClient restClient;

    public SslLabsClient(SslCacheRepository cacheRepository, RestClient.Builder restClientBuilder) {
        this.cacheRepository = cacheRepository;
        this.restClient = restClientBuilder.baseUrl("https://api.ssllabs.com/api/v3").build();
    }

    public SslResult analyze(String url) {
        long startTime = System.currentTimeMillis();
        String domain = extractDomain(url);

        Optional<SslCache> cachedOpt = cacheRepository.findById(Objects.requireNonNull(domain, "Domain must not be null"));
        if (cachedOpt.isPresent()) {
            SslCache cache = cachedOpt.get();
            if (cache.getCheckedAt().isAfter(Instant.now().minus(24, ChronoUnit.HOURS))) {
                System.out.println("====== CACHE HIT FOR DOMAIN " + domain + " ======");
                log.info("Using cached SSL grade {} for domain {}", cache.getGrade(), domain);
                return new SslResult(cache.getGrade(), true, System.currentTimeMillis() - startTime);
            }
        }

        String grade = pollSslLabs(domain);

        if (grade != null) {
            SslCache newCache = SslCache.builder()
                    .domain(domain)
                    .grade(grade)
                    .checkedAt(Instant.now())
                    .build();
            cacheRepository.save(Objects.requireNonNull(newCache));
        }

        return new SslResult(grade, false, System.currentTimeMillis() - startTime);
    }

    private String pollSslLabs(String domain) {
        long startTime = System.currentTimeMillis();
        long timeoutMs = 180_000; // 3 minutes max for SSL check

        try {
            while (true) {
                if (System.currentTimeMillis() - startTime > timeoutMs) {
                    log.warn("SSL Labs polling timed out for domain {}", domain);
                    return null;
                }

                JsonNode response = restClient.get()
                        .uri(uriBuilder -> uriBuilder
                                .path("/analyze")
                                .queryParam("host", domain)
                                .queryParam("all", "done")
                                .queryParam("fromCache", "on")
                                .build())
                        .retrieve()
                        .body(JsonNode.class);

                if (response == null) {
                    return null;
                }

                String status = response.path("status").asText();
                if ("READY".equals(status)) {
                    JsonNode endpoints = response.path("endpoints");
                    if (endpoints.isArray() && endpoints.size() > 0) {
                        return endpoints.get(0).path("grade").asText(null);
                    }
                    return null;
                } else if ("ERROR".equals(status)) {
                    return null;
                }

                Thread.sleep(10000);
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return null;
        } catch (Exception e) {
            return null;
        }
    }

    private String extractDomain(String url) {
        try {
            return new URI(url).getHost();
        } catch (Exception e) {
            throw new IllegalArgumentException("Invalid URL: " + url, e);
        }
    }
}
