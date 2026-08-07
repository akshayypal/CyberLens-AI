package com.cyberlens.ai;

/**
 * Thrown when the OpenAI API call fails or the response cannot be parsed.
 * Unchecked so callers can decide whether to catch (ExplanationService does,
 * ScanOrchestrator lets it propagate to its own guard).
 */
public class OpenAiException extends RuntimeException {

    public OpenAiException(String message) {
        super(message);
    }

    public OpenAiException(String message, Throwable cause) {
        super(message, cause);
    }
}
