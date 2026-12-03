package com.cyberlens.ai;

import com.cyberlens.finding.Finding;
import com.cyberlens.finding.FindingRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Map;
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
    public EnrichmentMetrics enrichAll(List<Finding> findings) {
        if (findings == null || findings.isEmpty()) {
            return new EnrichmentMetrics(0, 0, 0, 0);
        }
        long startTime = System.currentTimeMillis();
        log.info("Starting AI explanation enrichment for {} findings", findings.size());

        // ----------------------------------------------------------------
        // Step 0: Log unique-signature count (deduplication health check).
        // This tells us how many real Gemini calls will be needed in the
        // worst case (no DB cache hits at all), given ~15 RPM free-tier limit.
        // ----------------------------------------------------------------
        Set<String> uniqueSignatures = findings.stream()
                .map(com.cyberlens.finding.FindingSignature::computeSignature)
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

        long durationMs = System.currentTimeMillis() - startTime;
        log.info("AI enrichment complete — cache_hits={}, gemini_calls={}, failures={}, durationMs={}",
                hits, misses, failures, durationMs);
        return new EnrichmentMetrics(hits, misses, failures, durationMs);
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

        String signature = com.cyberlens.finding.FindingSignature.computeSignature(finding);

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

    public String generateExecutiveSummary(com.cyberlens.scan.Scan scan, List<Finding> findings) {
        if (findings == null || findings.isEmpty()) {
            return "No vulnerabilities were found during this scan.";
        }

        // Top 3 categories by count
        Map<String, Long> categoryCounts = findings.stream()
                .collect(Collectors.groupingBy(Finding::getCategory, Collectors.counting()));
        
        String topCategories = categoryCounts.entrySet().stream()
                .sorted((e1, e2) -> e2.getValue().compareTo(e1.getValue()))
                .limit(3)
                .map(e -> e.getKey() + " (" + e.getValue() + " findings)")
                .collect(Collectors.joining(", "));

        String scoreInfo = "N/A";
        if (scan.getScoreBreakdown() != null) {
            scoreInfo = String.format("Total: %d/100 (Vuln: %d/40, SSL: %d/25, Headers: %d/20, Cookies: %d/15)",
                    scan.getOverallScore(),
                    scan.getScoreBreakdown().getVulnerabilityScore(),
                    scan.getScoreBreakdown().getSslScore(),
                    scan.getScoreBreakdown().getHeaderScore(),
                    scan.getScoreBreakdown().getCookieScore());
        } else if (scan.getOverallScore() != null) {
            scoreInfo = String.format("Total: %d/100", scan.getOverallScore());
        }

        String prompt = String.format(
                "Generate a 1-2 sentence executive summary for a website security scan.\n" +
                "Score Breakdown: %s\n" +
                "Top Finding Categories: %s\n" +
                "Keep it professional, concise, and focused on the biggest risks or overall posture. " +
                "Do not include recommendations or greetings, just the summary.",
                scoreInfo, topCategories);

        try {
            return geminiClient.generateText(
                    "You are a cybersecurity expert writing an executive summary.",
                    prompt);
        } catch (Exception e) {
            log.warn("Failed to generate executive summary for scan {}: {}", scan.getId(), e.getMessage());
            return "Failed to generate executive summary due to an error.";
        }
    }
}
