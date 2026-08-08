package com.cyberlens.ai;

/**
 * Thrown when the Gemini API call fails or the response cannot be parsed.
 * Unchecked so callers can decide whether to catch (ExplanationService does,
 * ScanOrchestrator lets it propagate to its own guard).
 */
public class GeminiException extends RuntimeException {

    public GeminiException(String message) {
        super(message);
    }

    public GeminiException(String message, Throwable cause) {
        super(message, cause);
    }
}
