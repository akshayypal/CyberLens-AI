package com.cyberlens.ai;

import com.cyberlens.finding.Finding;
import com.cyberlens.finding.FindingRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Instant;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Generates AI explanations and remediations for each Finding via the Gemini API.
 *
 * Cache strategy (deduplication):
 *   signature = SHA-256(source | category | severity | normalizedKey)
 *
 *   normalizedKey strips per-scan noise:
 *   - HEADER: the specific header name (e.g. "x-frame-options")
 *   - COOKIE: sorted missing flag names (e.g. "httponly,samesite")
 *   - ZAP / SSL: empty string (category + severity identifies the type)
 *
 *   BEFORE making any Gemini calls the service computes all signatures and logs
 *   the unique-signature count. With the free tier at ~15 RPM, this is the
 *   critical check: if unique_signatures << total_findings the cache is working
 *   correctly; if unique_signatures ≈ total_findings on a big scan, investigate
 *   the normalizedKey logic.
 *
 * Failure isolation: a failed Gemini call for one finding leaves
 * ai_explanation null on that row only; the scan continues normally.
 * The frontend renders null as "explanation pending."
 */
@Service
@RequiredArgsConstructor
@Slf4j
@SuppressWarnings("null")
public class ExplanationService {

    private final GeminiClient geminiClient;
    private final ExplanationCacheRepository cacheRepository;
    private final FindingRepository findingRepository;

    /**
     * Enriches every finding in the list with an AI explanation and remediation.
     *
     * Step 0 — logs unique-signature count before touching the cache.
     * Step 1 — per finding: cache hit → copy; cache miss → call Gemini, persist.
     * Step 2 — logs final cache_hits / gemini_calls / failures summary.
     */
    public void enrichAll(List<Finding> findings) {
        if (findings == null || findings.isEmpty()) {
            return;
        }
        log.info("Starting AI explanation enrichment for {} findings", findings.size());

        // ----------------------------------------------------------------
        // Step 0: Log unique-signature count (deduplication health check).
        // This tells us how many real Gemini calls will be needed in the
        // worst case (no DB cache hits at all), given ~15 RPM free-tier limit.
        // ----------------------------------------------------------------
        Set<String> uniqueSignatures = findings.stream()
                .map(this::computeSignature)
                .collect(Collectors.toSet());

        log.info("Deduplication report — total_findings={} unique_signatures={} " +
                        "(worst-case Gemini calls if cache empty; free tier ~15 RPM)",
                findings.size(), uniqueSignatures.size());

        int hits     = 0;
        int misses   = 0;
        int failures = 0;

        for (Finding finding : findings) {
            try {
                boolean cacheHit = enrich(finding);
                if (cacheHit) hits++; else misses++;
            } catch (Exception e) {
                failures++;
                log.warn("AI explanation failed for finding id={} category='{}': {}",
                        finding.getId(), finding.getCategory(), e.getMessage());
            }
        }

        log.info("AI enrichment complete — cache_hits={}, gemini_calls={}, failures={}",
                hits, misses, failures);
    }

    /**
     * Enriches a single finding.
     *
     * @return true if the explanation came from cache; false if Gemini was called
     */
    boolean enrich(Finding finding) {
        if (finding.getAiExplanation() != null) {
            return true; // already enriched (e.g. re-run)
        }

        String signature = computeSignature(finding);

        Optional<ExplanationCache> cached = cacheRepository.findById(signature);
        if (cached.isPresent()) {
            log.info("CACHE HIT  sig={} category='{}'",
                    signature.substring(0, 8), finding.getCategory());
            applyToFinding(finding, cached.get().getExplanation(), cached.get().getRemediation());
            findingRepository.save(finding);
            return true;
        }

        log.info("CACHE MISS sig={} category='{}' → calling Gemini",
                signature.substring(0, 8), finding.getCategory());

        PromptTemplates.PromptPair prompts   = PromptTemplates.buildPrompt(finding);
        GeminiClient.AiResponse   aiResponse = geminiClient.chat(prompts.systemPrompt(), prompts.userPrompt());

        // Persist to cache so subsequent scans with the same finding type are free
        ExplanationCache entry = ExplanationCache.builder()
                .signature(signature)
                .category(finding.getCategory())
                .explanation(aiResponse.explanation())
                .remediation(aiResponse.remediation())
                .createdAt(Instant.now())
                .build();
        cacheRepository.save(entry);

        applyToFinding(finding, aiResponse.explanation(), aiResponse.remediation());
        findingRepository.save(finding);
        return false;
    }

    private void applyToFinding(Finding finding, String explanation, String remediation) {
        finding.setAiExplanation(explanation);
        finding.setRemediation(remediation);
    }

    // -----------------------------------------------------------------------
    // Signature computation
    // -----------------------------------------------------------------------

    String computeSignature(Finding finding) {
        String source   = finding.getSource()   != null ? finding.getSource().name()   : "UNKNOWN";
        String category = finding.getCategory() != null ? finding.getCategory()        : "";
        String severity = finding.getSeverity() != null ? finding.getSeverity().name() : "UNKNOWN";
        String normKey  = computeNormalizedKey(finding);

        String input = source + "|" + category + "|" + severity + "|" + normKey;
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(input.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(hash);
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is required but not available", e);
        }
    }

    /**
     * Extracts a normalised, scan-stable key from the finding's rawDetail.
     *
     * HEADER → the header name ("x-frame-options")
     * COOKIE → sorted missing attribute names ("httponly,samesite")
     * ZAP/SSL → "" (category + severity is sufficient)
     */
    private String computeNormalizedKey(Finding finding) {
        if (finding.getSource() == null) return "";
        return switch (finding.getSource()) {
            case HEADER -> extractHeaderName(finding.getRawDetail());
            case COOKIE -> extractMissingFlags(finding.getRawDetail());
            default     -> "";
        };
    }

    /** Extracts "x-frame-options" from "Missing header: x-frame-options" */
    private String extractHeaderName(String rawDetail) {
        if (rawDetail == null) return "";
        String lower = rawDetail.toLowerCase();
        int idx = lower.indexOf("missing header:");
        if (idx >= 0) {
            return lower.substring(idx + "missing header:".length()).trim();
        }
        return lower.trim();
    }

    /**
     * Extracts sorted flag names from
     * "Cookie 'name' is missing attributes: Secure, HttpOnly"
     * → "httponly,secure"
     */
    private String extractMissingFlags(String rawDetail) {
        if (rawDetail == null) return "";
        String lower = rawDetail.toLowerCase();
        int idx = lower.indexOf("missing attributes:");
        if (idx >= 0) {
            String flags = rawDetail.substring(idx + "missing attributes:".length()).trim();
            return Arrays.stream(flags.split(","))
                    .map(String::trim)
                    .map(String::toLowerCase)
                    .sorted()
                    .collect(Collectors.joining(","));
        }
        return "";
    }
}
