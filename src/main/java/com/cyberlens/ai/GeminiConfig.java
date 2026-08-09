package com.cyberlens.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.client.RestClient;

/**
 * Produces the Gemini-specific {@link RestClient} as a named Spring bean.
 *
 * Separating construction from {@link GeminiClient} means the client itself
 * takes an already-built RestClient — tests can supply a mock-backed one from
 * MockRestServiceServer without the factory being overwritten inside the
 * client constructor.
 */
@Configuration
public class GeminiConfig {

    @Bean("geminiRestClient")
    @SuppressWarnings("null")
    public RestClient geminiRestClient(
            @Value("${gemini.api-key}") String apiKey,
            @Value("${gemini.base-url:https://generativelanguage.googleapis.com/v1beta}") String baseUrl,
            RestClient.Builder restClientBuilder) {

        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(10_000);  // 10 s
        factory.setReadTimeout(60_000);     // 60 s  (Gemini can be slow on first call)

        return restClientBuilder
                .baseUrl(baseUrl)
                .defaultHeader("x-goog-api-key", apiKey)
                .defaultHeader("Content-Type", "application/json")
                .requestFactory(factory)
                .build();
    }

    @Bean
    public GeminiClient geminiClient(
            @Value("${gemini.model:gemini-2.5-flash}") String model,
            RestClient geminiRestClient,
            ObjectMapper objectMapper) {
        return new GeminiClient(geminiRestClient, model, objectMapper);
    }
}
