package com.cyberlens.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Thin wrapper around the OpenAI Chat Completions API.
 *
 * API key is read from the OPENAI_API_KEY environment variable via
 * ${openai.api-key} — it is never hardcoded here or in application.yml.
 *
 * Returns a structured {@link AiResponse} parsed from the JSON that the
 * model was instructed to produce.
 */
@Component
@Slf4j
@SuppressWarnings("null")
public class OpenAiClient {

    private final RestClient restClient;
    private final String model;
    private final ObjectMapper objectMapper;

    public OpenAiClient(
            @Value("${openai.api-key}") String apiKey,
            @Value("${openai.base-url:https://api.openai.com/v1}") String baseUrl,
            @Value("${openai.model:gpt-4o-mini}") String model,
            RestClient.Builder restClientBuilder,
            ObjectMapper objectMapper) {
        this.model = model;
        this.objectMapper = objectMapper;
        this.restClient = restClientBuilder
                .baseUrl(baseUrl)
                .defaultHeader("Authorization", "Bearer " + apiKey)
                .defaultHeader("Content-Type", "application/json")
                .build();
    }

    /**
     * Sends a chat completion request and parses the JSON response.
     *
     * @param systemPrompt the system-role message (framing + format instructions)
     * @param userPrompt   the user-role message (the specific finding details)
     * @return parsed {@link AiResponse} containing explanation and remediation
     * @throws OpenAiException if the HTTP call fails or the response cannot be parsed
     */
    public AiResponse chat(String systemPrompt, String userPrompt) {
        Map<String, Object> requestBody = new LinkedHashMap<>();
        requestBody.put("model", model);
        requestBody.put("messages", List.of(
                Map.of("role", "system", "content", systemPrompt),
                Map.of("role", "user", "content", userPrompt)
        ));
        requestBody.put("response_format", Map.of("type", "json_object"));
        requestBody.put("temperature", 0.3);

        try {
            JsonNode response = restClient.post()
                    .uri("/chat/completions")
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestBody)
                    .retrieve()
                    .body(JsonNode.class);

            if (response == null) {
                throw new OpenAiException("OpenAI returned an empty response body");
            }

            JsonNode choices = response.path("choices");
            if (!choices.isArray() || choices.isEmpty()) {
                throw new OpenAiException("OpenAI response contained no choices: " + response);
            }

            String content = choices.get(0).path("message").path("content").asText(null);
            if (content == null || content.isBlank()) {
                throw new OpenAiException("OpenAI message content was empty");
            }

            JsonNode parsed = objectMapper.readTree(content);
            String explanation = parsed.path("explanation").asText(null);
            String remediation = parsed.path("remediation").asText(null);

            if (explanation == null || remediation == null) {
                throw new OpenAiException("OpenAI JSON missing 'explanation' or 'remediation' fields: " + content);
            }

            log.debug("OpenAI response parsed successfully (model={})", model);
            return new AiResponse(explanation, remediation);

        } catch (OpenAiException e) {
            throw e;
        } catch (Exception e) {
            throw new OpenAiException("OpenAI API call failed: " + e.getMessage(), e);
        }
    }

    /**
     * Structured response parsed from the AI model's JSON output.
     */
    public record AiResponse(String explanation, String remediation) {}
}
