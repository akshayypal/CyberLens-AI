package com.cyberlens.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.*;
import static org.springframework.test.web.client.response.MockRestResponseCreators.*;

/**
 * Unit tests for GeminiClient.
 *
 * Uses Spring's MockRestServiceServer to intercept HTTP calls and verify:
 * - Correct path: /models/{model}:generateContent
 * - Auth header: x-goog-api-key (NOT Authorization Bearer — that is the OpenAI shape)
 * - Request body shape: system_instruction, contents, generationConfig
 * - Response parsing: candidates[0].content.parts[0].text → JSON → explanation+remediation
 *
 * GeminiClient now accepts an already-built RestClient, so we:
 *   1. Create a RestClient.Builder
 *   2. Bind MockRestServiceServer to it (installs mock factory)
 *   3. Build the RestClient (mock factory is in place)
 *   4. Pass the built RestClient directly to GeminiClient
 * This avoids the old pattern where GeminiClient called .requestFactory() on the
 * builder, which replaced MockRestServiceServer's factory.
 */
@SuppressWarnings("null")
class GeminiClientTest {

    private static final String FAKE_API_KEY = "AIzaSy-test-key-1234";
    private static final String MODEL        = "gemini-2.5-flash";
    private static final String BASE_URL     = "https://generativelanguage.googleapis.com/v1beta";

    private MockRestServiceServer mockServer;
    private GeminiClient          client;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder().baseUrl(BASE_URL)
                .defaultHeader("x-goog-api-key", FAKE_API_KEY)
                .defaultHeader("Content-Type", "application/json");

        // Bind mock FIRST — installs mock factory on the builder
        mockServer = MockRestServiceServer.bindTo(builder).build();

        // Build the RestClient — mock factory is now in place
        RestClient mockBackedRestClient = builder.build();

        // GeminiClient accepts the already-built RestClient directly
        client = new GeminiClient(mockBackedRestClient, MODEL, new ObjectMapper());
    }

    @AfterEach
    void verifyAllExpectationsMet() {
        mockServer.verify();
    }

    // -----------------------------------------------------------------------
    // Happy path — well-formed Gemini JSON response
    // -----------------------------------------------------------------------
    @Test
    void chat_happyPath_parsesExplanationAndRemediation() {
        String innerJson = "{\"explanation\": \"Use parameterised queries.\", " +
                           "\"remediation\": \"Replace concatenated SQL with PreparedStatement.\"}";
        String responseJson = geminiResponse(innerJson);

        mockServer
                .expect(requestTo(BASE_URL + "/models/" + MODEL + ":generateContent"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("x-goog-api-key", FAKE_API_KEY))
                .andExpect(header("Content-Type", MediaType.APPLICATION_JSON_VALUE))
                .andRespond(withSuccess(responseJson, MediaType.APPLICATION_JSON));

        GeminiClient.AiResponse response = client.chat("system prompt", "user prompt");

        assertEquals("Use parameterised queries.", response.explanation());
        assertEquals("Replace concatenated SQL with PreparedStatement.", response.remediation());
    }

    // -----------------------------------------------------------------------
    // Request body shape — must use Gemini format, NOT OpenAI format
    // -----------------------------------------------------------------------
    @Test
    void chat_requestBody_usesGeminiShape() {
        String innerJson = "{\"explanation\": \"exp\", \"remediation\": \"rem\"}";

        mockServer
                .expect(requestTo(BASE_URL + "/models/" + MODEL + ":generateContent"))
                .andExpect(method(HttpMethod.POST))
                // Gemini system instruction (not OpenAI's messages[0].role=system)
                .andExpect(jsonPath("$.system_instruction.parts[0].text").value("the system prompt"))
                // Gemini user content
                .andExpect(jsonPath("$.contents[0].role").value("user"))
                .andExpect(jsonPath("$.contents[0].parts[0].text").value("the user prompt"))
                // JSON mode — response_mime_type = application/json
                .andExpect(jsonPath("$.generationConfig.response_mime_type").value("application/json"))
                .andRespond(withSuccess(geminiResponse(innerJson), MediaType.APPLICATION_JSON));

        client.chat("the system prompt", "the user prompt");
    }

    // -----------------------------------------------------------------------
    // Verify x-goog-api-key header is sent (Gemini shape, not Authorization Bearer)
    // -----------------------------------------------------------------------
    @Test
    void chat_sendsGoogApiKeyHeader() {
        String innerJson = "{\"explanation\": \"exp\", \"remediation\": \"rem\"}";

        mockServer
                .expect(requestTo(BASE_URL + "/models/" + MODEL + ":generateContent"))
                .andExpect(header("x-goog-api-key", FAKE_API_KEY))
                .andRespond(withSuccess(geminiResponse(innerJson), MediaType.APPLICATION_JSON));

        GeminiClient.AiResponse response = client.chat("sys", "usr");
        assertNotNull(response.explanation());
    }

    // -----------------------------------------------------------------------
    // Error handling — empty candidates array
    // -----------------------------------------------------------------------
    @Test
    void chat_emptyCandidates_throwsGeminiException() {
        mockServer
                .expect(requestTo(BASE_URL + "/models/" + MODEL + ":generateContent"))
                .andRespond(withSuccess("{\"candidates\": []}", MediaType.APPLICATION_JSON));

        assertThrows(GeminiException.class, () -> client.chat("s", "u"));
    }

    // -----------------------------------------------------------------------
    // Error handling — malformed JSON in parts[0].text
    // -----------------------------------------------------------------------
    @Test
    void chat_malformedTextJson_throwsGeminiException() {
        mockServer
                .expect(requestTo(BASE_URL + "/models/" + MODEL + ":generateContent"))
                .andRespond(withSuccess(geminiResponse("this is not valid json at all"),
                        MediaType.APPLICATION_JSON));

        assertThrows(GeminiException.class, () -> client.chat("s", "u"));
    }

    // -----------------------------------------------------------------------
    // Error handling — missing explanation field
    // -----------------------------------------------------------------------
    @Test
    void chat_missingExplanationField_throwsGeminiException() {
        mockServer
                .expect(requestTo(BASE_URL + "/models/" + MODEL + ":generateContent"))
                .andRespond(withSuccess(geminiResponse("{\"remediation\": \"do something\"}"),
                        MediaType.APPLICATION_JSON));

        assertThrows(GeminiException.class, () -> client.chat("s", "u"));
    }

    // -----------------------------------------------------------------------
    // Error handling — HTTP 401 (bad key)
    // -----------------------------------------------------------------------
    @Test
    void chat_http401_throwsGeminiException() {
        mockServer
                .expect(requestTo(BASE_URL + "/models/" + MODEL + ":generateContent"))
                .andRespond(withUnauthorizedRequest());

        assertThrows(GeminiException.class, () -> client.chat("s", "u"));
    }

    @Test
    void generateText_happyPath_omitsJsonMimeTypeAndReturnsTrimmedText() {
        String responseJson = geminiResponse("  Your site has 2 high-risk issues.  ");

        mockServer
                .expect(requestTo(BASE_URL + "/models/" + MODEL + ":generateContent"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("x-goog-api-key", FAKE_API_KEY))
                .andExpect(jsonPath("$.system_instruction.parts[0].text").value("sys summary"))
                .andExpect(jsonPath("$.contents[0].parts[0].text").value("usr summary"))
                .andExpect(jsonPath("$.generationConfig").doesNotExist())
                .andRespond(withSuccess(responseJson, MediaType.APPLICATION_JSON));

        String result = client.generateText("sys summary", "usr summary");
        assertEquals("Your site has 2 high-risk issues.", result);
    }

    // -----------------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------------

    /**
     * Wraps a text value inside the Gemini generateContent response envelope.
     * When response_mime_type=application/json, Gemini returns JSON in parts[0].text.
     */
    private String geminiResponse(String textContent) {
        String escaped = textContent
                .replace("\\", "\\\\")
                .replace("\"", "\\\"");
        return String.format(
                "{\"candidates\": [{\"content\": {\"parts\": [{\"text\": \"%s\"}]}, \"finishReason\": \"STOP\"}]}",
                escaped);
    }
}
