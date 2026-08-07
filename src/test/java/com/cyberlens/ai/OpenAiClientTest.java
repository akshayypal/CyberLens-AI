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
 * Unit tests for OpenAiClient.
 *
 * Uses Spring's MockRestServiceServer (no external dependency) to intercept
 * HTTP calls and verify the exact request shape sent to the OpenAI API:
 * correct path, Authorization header, Content-Type, and body fields.
 */
@SuppressWarnings("null")
class OpenAiClientTest {

    private static final String FAKE_API_KEY = "sk-test-key-1234";
    private static final String MODEL        = "gpt-4o-mini";
    private static final String BASE_URL     = "https://api.openai.com/v1";

    private MockRestServiceServer mockServer;
    private OpenAiClient client;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder();
        mockServer = MockRestServiceServer.bindTo(builder).build();
        client = new OpenAiClient(FAKE_API_KEY, BASE_URL, MODEL, builder, new ObjectMapper());
    }

    @AfterEach
    void verify() {
        // Ensures all expected requests were actually made
        mockServer.verify();
    }

    // -----------------------------------------------------------------------
    // Happy path — well-formed JSON response
    // -----------------------------------------------------------------------
    @Test
    void chat_happyPath_parsesExplanationAndRemediation() throws Exception {
        String responseJson = """
                {
                  "choices": [{
                    "message": {
                      "content": "{\\"explanation\\": \\"Use parameterised queries.\\", \\"remediation\\": \\"Replace concatenated SQL with PreparedStatement.\\"}"
                    }
                  }]
                }
                """;

        mockServer
                .expect(requestTo(BASE_URL + "/chat/completions"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "Bearer " + FAKE_API_KEY))
                .andExpect(header("Content-Type", MediaType.APPLICATION_JSON_VALUE))
                .andRespond(withSuccess(responseJson, MediaType.APPLICATION_JSON));

        OpenAiClient.AiResponse response = client.chat("system prompt", "user prompt");

        assertEquals("Use parameterised queries.", response.explanation());
        assertEquals("Replace concatenated SQL with PreparedStatement.", response.remediation());
    }

    // -----------------------------------------------------------------------
    // Request body contains required fields
    // -----------------------------------------------------------------------
    @Test
    void chat_requestBody_containsModelAndMessages() throws Exception {
        String responseJson = validResponseJson("exp", "rem");

        mockServer
                .expect(requestTo(BASE_URL + "/chat/completions"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(jsonPath("$.model").value(MODEL))
                .andExpect(jsonPath("$.messages[0].role").value("system"))
                .andExpect(jsonPath("$.messages[0].content").value("the system prompt"))
                .andExpect(jsonPath("$.messages[1].role").value("user"))
                .andExpect(jsonPath("$.messages[1].content").value("the user prompt"))
                .andExpect(jsonPath("$.response_format.type").value("json_object"))
                .andRespond(withSuccess(responseJson, MediaType.APPLICATION_JSON));

        client.chat("the system prompt", "the user prompt");
    }

    // -----------------------------------------------------------------------
    // Error handling — empty choices array
    // -----------------------------------------------------------------------
    @Test
    void chat_emptyChoices_throwsOpenAiException() {
        String responseJson = "{\"choices\": []}";

        mockServer
                .expect(requestTo(BASE_URL + "/chat/completions"))
                .andRespond(withSuccess(responseJson, MediaType.APPLICATION_JSON));

        assertThrows(OpenAiException.class, () -> client.chat("s", "u"));
    }

    // -----------------------------------------------------------------------
    // Error handling — malformed JSON in content field
    // -----------------------------------------------------------------------
    @Test
    void chat_malformedContentJson_throwsOpenAiException() {
        String responseJson = """
                {
                  "choices": [{
                    "message": { "content": "this is not valid json at all" }
                  }]
                }
                """;

        mockServer
                .expect(requestTo(BASE_URL + "/chat/completions"))
                .andRespond(withSuccess(responseJson, MediaType.APPLICATION_JSON));

        assertThrows(OpenAiException.class, () -> client.chat("s", "u"));
    }

    // -----------------------------------------------------------------------
    // Error handling — missing explanation field in content JSON
    // -----------------------------------------------------------------------
    @Test
    void chat_missingExplanationField_throwsOpenAiException() {
        // Valid JSON but no "explanation" key
        String innerJson = "{\\\"remediation\\\": \\\"do something\\\"}";
        String responseJson = "{\"choices\": [{\"message\": {\"content\": \"" + innerJson + "\"}}]}";

        mockServer
                .expect(requestTo(BASE_URL + "/chat/completions"))
                .andRespond(withSuccess(responseJson, MediaType.APPLICATION_JSON));

        assertThrows(OpenAiException.class, () -> client.chat("s", "u"));
    }

    // -----------------------------------------------------------------------
    // Error handling — HTTP 429 (rate limit)
    // -----------------------------------------------------------------------
    @Test
    void chat_http429_throwsOpenAiException() {
        mockServer
                .expect(requestTo(BASE_URL + "/chat/completions"))
                .andRespond(withTooManyRequests());

        assertThrows(OpenAiException.class, () -> client.chat("s", "u"));
    }

    // -----------------------------------------------------------------------
    // Error handling — HTTP 401 (bad key)
    // -----------------------------------------------------------------------
    @Test
    void chat_http401_throwsOpenAiException() {
        mockServer
                .expect(requestTo(BASE_URL + "/chat/completions"))
                .andRespond(withUnauthorizedRequest());

        assertThrows(OpenAiException.class, () -> client.chat("s", "u"));
    }

    // -----------------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------------
    private String validResponseJson(String explanation, String remediation) {
        // Escape inner quotes for the nested JSON string
        String inner = String.format(
                "{\\\"explanation\\\": \\\"%s\\\", \\\"remediation\\\": \\\"%s\\\"}",
                explanation, remediation);
        return String.format(
                "{\"choices\": [{\"message\": {\"content\": \"%s\"}}]}",
                inner);
    }
}
