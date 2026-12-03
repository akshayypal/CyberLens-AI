package com.cyberlens.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;

import java.util.List;
import java.util.Map;

/**
 * Thin wrapper around the Google Gemini generateContent API.
 *
 * Endpoint (relative to base URL configured in GeminiConfig):
 *   /models/{model}:generateContent
 *
 * Auth: x-goog-api-key header — configured on the RestClient in GeminiConfig.
 *       NOT Authorization Bearer (that is the OpenAI shape).
 * API key is injected from GEMINI_API_KEY env var; never hardcoded here.
 *
 * Request body shape (Gemini-specific, not OpenAI-compatible):
 *   {
 *     "system_instruction": { "parts": [{ "text": "<system framing>" }] },
 *     "contents": [{ "role": "user", "parts": [{ "text": "<finding prompt>" }] }],
 *     "generationConfig": { "response_mime_type": "application/json" }
 *   }
 *
 * generationConfig.response_mime_type = "application/json" constrains the model
 * output to valid JSON — do not rely on prompting alone to get valid JSON back.
 *
 * Response parsing:
 *   candidates[0].content.parts[0].text  →  the raw JSON string
 *   → parse it → extract "explanation" and "remediation" fields
 *
 * Rate limits (free tier ~15 RPM):
 *   ExplanationService deduplicates by signature before calling here.
 *   This client also retries up to 3 times on HTTP 429 with exponential backoff
 *   (4s → 8s → 16s) to handle burst overruns gracefully.
 *
 * Construction is managed by {@link GeminiConfig} — the already-built RestClient
 * (with timeouts and auth header pre-configured) is injected directly. This
 * separation lets tests supply a mock-backed RestClient without the factory
 * being overwritten.
 */
@Slf4j
@SuppressWarnings("null")
public class GeminiClient {

    private static final String GENERATE_PATH    = "/models/{model}:generateContent";
    private static final int    MAX_RETRIES      = 3;
    private static final long   INITIAL_DELAY_MS = 4_000L;   // 4 s → 8 s → 16 s

    private final RestClient   restClient;
    private final String       model;
    private final ObjectMapper objectMapper;

    /**
     * Accepts an already-built, fully-configured RestClient (base URL, auth header,
     * and timeout already set by {@link GeminiConfig}).
     */
    public GeminiClient(RestClient restClient, String model, ObjectMapper objectMapper) {
        this.restClient   = restClient;
        this.model        = model;
        this.objectMapper = objectMapper;
        log.info("GeminiClient ready — model={}", model);
    }

    /**
     * Sends a generateContent request to Gemini and parses the JSON response.
     *
     * @param systemPrompt the system instruction (framing for a developer with
     *                     limited security background)
     * @param userPrompt   the finding-specific prompt
     * @return parsed {@link AiResponse} with explanation and remediation fields
     * @throws GeminiException if the HTTP call fails, the response cannot be parsed,
     *                         or all retry attempts are exhausted on rate-limit errors
     */
    public AiResponse chat(String systemPrompt, String userPrompt) {
        // Gemini request body — distinct from OpenAI's messages[] shape
        Map<String, Object> requestBody = Map.of(
                "system_instruction", Map.of(
                        "parts", List.of(Map.of("text", systemPrompt))
                ),
                "contents", List.of(Map.of(
                        "role", "user",
                        "parts", List.of(Map.of("text", userPrompt))
                )),
                "generationConfig", Map.of(
                        "response_mime_type", "application/json"
                )
        );

        String text = executeWithRetry(requestBody, 0, INITIAL_DELAY_MS);
        return parseJsonAiResponse(text);
    }

    /**
     * Sends a plain-text generateContent request to Gemini (without JSON-schema constraint)
     * for free-form summaries such as executive summaries.
     *
     * @param systemPrompt the system instruction
     * @param userPrompt   the user prompt
     * @return trimmed plain-text response from the model
     * @throws GeminiException if the HTTP call fails, returns no text, or exhausts 429 retries
     */
    public String generateText(String systemPrompt, String userPrompt) {
        Map<String, Object> requestBody = Map.of(
                "system_instruction", Map.of(
                        "parts", List.of(Map.of("text", systemPrompt))
                ),
                "contents", List.of(Map.of(
                        "role", "user",
                        "parts", List.of(Map.of("text", userPrompt))
                ))
        );

        return executeWithRetry(requestBody, 0, INITIAL_DELAY_MS).trim();
    }

    // -----------------------------------------------------------------------
    // Internal retry loop
    // -----------------------------------------------------------------------

    private String executeWithRetry(Map<String, Object> requestBody, int attempt, long delayMs) {
        try {
            JsonNode response = restClient.post()
                    .uri(GENERATE_PATH, model)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(requestBody)
                    .retrieve()
                    .onStatus(status -> status.value() == 429, (req, res) -> {
                        throw new HttpClientErrorException(res.getStatusCode(),
                                "Gemini rate limit exceeded (429)");
                    })
                    .body(JsonNode.class);

            return extractCandidateText(response);

        } catch (HttpClientErrorException ex) {
            int status = ex.getStatusCode().value();

            if (status == 429 && attempt < MAX_RETRIES) {
                log.warn("Gemini 429 rate-limit hit (attempt {}/{}); backing off {}ms",
                        attempt + 1, MAX_RETRIES, delayMs);
                sleepQuietly(delayMs);
                return executeWithRetry(requestBody, attempt + 1, delayMs * 2);
            }

            throw new GeminiException("Gemini HTTP " + status + ": " + ex.getMessage(), ex);

        } catch (GeminiException e) {
            throw e;
        } catch (Exception e) {
            throw new GeminiException("Gemini API call failed: " + e.getMessage(), e);
        }
    }

    // -----------------------------------------------------------------------
    // Response parsing — candidates[0].content.parts[0].text
    // -----------------------------------------------------------------------

    private String extractCandidateText(JsonNode response) {
        if (response == null) {
            throw new GeminiException("Gemini returned an empty response body");
        }

        JsonNode candidates = response.path("candidates");
        if (!candidates.isArray() || candidates.isEmpty()) {
            throw new GeminiException("Gemini response contained no candidates: " + response);
        }

        String text = candidates.get(0)
                .path("content")
                .path("parts")
                .path(0)
                .path("text")
                .asText(null);

        if (text == null || text.isBlank()) {
            String finishReason = candidates.get(0).path("finishReason").asText("UNKNOWN");
            throw new GeminiException(
                    "Gemini candidate text was empty (finishReason=" + finishReason + ")");
        }

        return text;
    }

    private AiResponse parseJsonAiResponse(String text) {
        // text is already a JSON string when response_mime_type=application/json
        try {
            JsonNode parsed      = objectMapper.readTree(text);
            String   explanation = parsed.path("explanation").asText(null);
            String   remediation = parsed.path("remediation").asText(null);

            if (explanation == null || remediation == null) {
                throw new GeminiException(
                        "Gemini JSON missing 'explanation' or 'remediation' fields: " + text);
            }

            log.debug("Gemini response parsed successfully (model={})", model);
            return new AiResponse(explanation, remediation);

        } catch (GeminiException e) {
            throw e;
        } catch (Exception e) {
            throw new GeminiException(
                    "Failed to parse Gemini JSON response: " + e.getMessage() +
                    " — raw text: " + text, e);
        }
    }

    // -----------------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------------

    private static void sleepQuietly(long millis) {
        try {
            Thread.sleep(millis);
        } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
        }
    }

    // -----------------------------------------------------------------------
    // Public types
    // -----------------------------------------------------------------------

    /** Structured response parsed from the Gemini model's JSON output. */
    public record AiResponse(String explanation, String remediation) {}
}
