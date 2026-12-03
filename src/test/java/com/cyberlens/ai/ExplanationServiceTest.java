package com.cyberlens.ai;

import com.cyberlens.common.FindingSource;
import com.cyberlens.common.Severity;
import com.cyberlens.finding.Finding;
import com.cyberlens.finding.FindingRepository;
import com.cyberlens.finding.FindingSignature;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

/**
 * Unit tests for ExplanationService.
 *
 * Tests the three critical behaviours:
 *   1. Cache HIT  — GeminiClient.chat() is never called; explanation copied from cache
 *   2. Cache MISS — GeminiClient.chat() called once; entry persisted to cache; finding updated
 *   3. Failure isolation — GeminiClient throws; enrichAll() completes; finding.aiExplanation remains null
 */
@ExtendWith(MockitoExtension.class)
@SuppressWarnings("null")
class ExplanationServiceTest {

    @Mock private GeminiClient               geminiClient;
    @Mock private ExplanationCacheRepository cacheRepository;
    @Mock private FindingRepository          findingRepository;

    private ExplanationService service;

    @BeforeEach
    void setUp() {
        service = new ExplanationService(geminiClient, cacheRepository, findingRepository);
    }

    // -----------------------------------------------------------------------
    // 1. Cache HIT
    // -----------------------------------------------------------------------
    @Test
    void enrichAll_cacheHit_neverCallsGemini() {
        Finding finding = zapFinding(Severity.HIGH, "SQL Injection");
        String signature = FindingSignature.computeSignature(finding);

        ExplanationCache cached = ExplanationCache.builder()
                .signature(signature)
                .category("SQL Injection")
                .explanation("Cached explanation.")
                .remediation("Cached remediation.")
                .createdAt(java.time.Instant.now())
                .build();

        when(cacheRepository.findById(signature)).thenReturn(Optional.of(cached));
        when(findingRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        service.enrichAll(List.of(finding));

        // Gemini must not be called on a cache hit
        verifyNoInteractions(geminiClient);

        assertEquals("Cached explanation.", finding.getAiExplanation());
        assertEquals("Cached remediation.", finding.getRemediation());

        verify(findingRepository, times(1)).save(finding);
        // Cache itself must NOT be written on a hit
        verify(cacheRepository, never()).save(any());
    }

    @Test
    void enrich_returnsTrue_onCacheHit() {
        Finding finding = zapFinding(Severity.MEDIUM, "Cross Site Scripting (XSS)");
        String signature = FindingSignature.computeSignature(finding);
        ExplanationCache cached = cachedEntry(signature, "xss-explanation", "xss-remediation");
        when(cacheRepository.findById(signature)).thenReturn(Optional.of(cached));
        when(findingRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        boolean hit = service.enrich(finding);

        assertTrue(hit, "enrich() should return true on a cache hit");
    }

    // -----------------------------------------------------------------------
    // 2. Cache MISS → Gemini called, cache populated, finding updated
    // -----------------------------------------------------------------------
    @Test
    void enrichAll_cacheMiss_callsGeminiAndPersists() {
        Finding finding = zapFinding(Severity.CRITICAL, "SQL Injection");
        String signature = FindingSignature.computeSignature(finding);

        when(cacheRepository.findById(signature)).thenReturn(Optional.empty());
        when(geminiClient.chat(any(), any()))
                .thenReturn(new GeminiClient.AiResponse("AI explanation.", "AI remediation."));
        when(cacheRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(findingRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        service.enrichAll(List.of(finding));

        // Gemini called exactly once
        verify(geminiClient, times(1)).chat(any(), any());

        // Cache entry persisted with correct fields
        ArgumentCaptor<ExplanationCache> cacheCaptor = ArgumentCaptor.forClass(ExplanationCache.class);
        verify(cacheRepository, times(1)).save(cacheCaptor.capture());
        ExplanationCache saved = cacheCaptor.getValue();
        assertEquals(signature,         saved.getSignature());
        assertEquals("SQL Injection",   saved.getCategory());
        assertEquals("AI explanation.", saved.getExplanation());
        assertEquals("AI remediation.", saved.getRemediation());
        assertNotNull(saved.getCreatedAt());

        // Finding updated
        assertEquals("AI explanation.", finding.getAiExplanation());
        assertEquals("AI remediation.", finding.getRemediation());
        verify(findingRepository, times(1)).save(finding);
    }

    @Test
    void enrich_returnsFalse_onCacheMiss() {
        Finding finding = headerFinding("Missing header: x-frame-options");
        String signature = FindingSignature.computeSignature(finding);
        when(cacheRepository.findById(signature)).thenReturn(Optional.empty());
        when(geminiClient.chat(any(), any()))
                .thenReturn(new GeminiClient.AiResponse("explanation", "remediation"));
        when(cacheRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(findingRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        boolean hit = service.enrich(finding);

        assertFalse(hit, "enrich() should return false on a cache miss");
    }

    @Test
    void enrichAll_multipleFindings_sameType_geminiCalledOnce() {
        // Two findings with identical logical type → second one hits the cache populated by the first
        Finding f1 = zapFinding(Severity.HIGH, "SQL Injection");
        Finding f2 = zapFinding(Severity.HIGH, "SQL Injection");

        String signature = FindingSignature.computeSignature(f1);
        // First call: cache miss; after that the real save is called, but we stub simply
        when(cacheRepository.findById(signature))
                .thenReturn(Optional.empty())               // first call → miss
                .thenReturn(Optional.of(cachedEntry(signature, "exp", "rem"))); // second → hit
        when(geminiClient.chat(any(), any()))
                .thenReturn(new GeminiClient.AiResponse("exp", "rem"));
        when(cacheRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(findingRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        service.enrichAll(List.of(f1, f2));

        // Gemini only called once — second finding uses the cached result
        verify(geminiClient, times(1)).chat(any(), any());
        assertEquals("exp", f1.getAiExplanation());
        assertEquals("exp", f2.getAiExplanation());
    }

    // -----------------------------------------------------------------------
    // 3. Failure isolation — one bad finding must not abort the rest
    // -----------------------------------------------------------------------
    @Test
    void enrichAll_geminiThrows_findingRemainsNullAndOthersSucceed() {
        Finding badFinding  = zapFinding(Severity.HIGH, "SQL Injection");
        Finding goodFinding = headerFinding("Missing header: referrer-policy");

        String badSig  = FindingSignature.computeSignature(badFinding);
        String goodSig = FindingSignature.computeSignature(goodFinding);

        when(cacheRepository.findById(badSig)).thenReturn(Optional.empty());
        when(cacheRepository.findById(goodSig)).thenReturn(Optional.empty());

        // Use answer-based dispatch: inspect the user-prompt to decide which finding is being processed
        when(geminiClient.chat(any(), any())).thenAnswer(inv -> {
            String userPrompt = inv.getArgument(1, String.class);
            if (userPrompt.contains("SQL Injection") || userPrompt.toLowerCase().contains("sql")) {
                throw new GeminiException("Rate limit exceeded");
            }
            return new GeminiClient.AiResponse("good explanation", "good remediation");
        });

        when(cacheRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));
        when(findingRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        // Must NOT throw — failure is swallowed per-finding
        assertDoesNotThrow(() -> service.enrichAll(List.of(badFinding, goodFinding)));

        // Failed finding: ai_explanation stays null
        assertNull(badFinding.getAiExplanation());
        assertNull(badFinding.getRemediation());

        // Good finding: still enriched
        assertEquals("good explanation", goodFinding.getAiExplanation());
        assertEquals("good remediation", goodFinding.getRemediation());
    }

    @Test
    void enrichAll_emptyList_doesNothing() {
        assertDoesNotThrow(() -> service.enrichAll(List.of()));
        verifyNoInteractions(geminiClient, cacheRepository, findingRepository);
    }

    @Test
    void enrichAll_nullList_doesNothing() {
        assertDoesNotThrow(() -> service.enrichAll(null));
        verifyNoInteractions(geminiClient, cacheRepository, findingRepository);
    }

    @Test
    void enrich_alreadyEnriched_skipsWithoutCacheOrApiCall() {
        Finding finding = zapFinding(Severity.LOW, "Open Redirect");
        finding.setAiExplanation("pre-existing explanation");

        boolean hit = service.enrich(finding);

        assertTrue(hit);
        verifyNoInteractions(geminiClient, cacheRepository, findingRepository);
    }

    // -----------------------------------------------------------------------
    // 4. Executive summary generation
    // -----------------------------------------------------------------------
    @Test
    void generateExecutiveSummary_callsGenerateTextAndReturnsPlainSummary() {
        com.cyberlens.scan.Scan scan = com.cyberlens.scan.Scan.builder()
                .url("https://example.com")
                .overallScore(72)
                .build();
        Finding f = zapFinding(Severity.HIGH, "SQL Injection");

        when(geminiClient.generateText(any(), any()))
                .thenReturn("The site scored 72/100 with a high-severity SQL Injection issue.");

        String summary = service.generateExecutiveSummary(scan, List.of(f));

        assertEquals("The site scored 72/100 with a high-severity SQL Injection issue.", summary);
        verify(geminiClient, times(1)).generateText(any(), contains("Total: 72/100"));
        verify(geminiClient, never()).chat(any(), any());
    }

    @Test
    void generateExecutiveSummary_onFailure_returnsFallbackMessage() {
        com.cyberlens.scan.Scan scan = com.cyberlens.scan.Scan.builder()
                .url("https://example.com")
                .overallScore(50)
                .build();
        Finding f = zapFinding(Severity.MEDIUM, "XSS");

        when(geminiClient.generateText(any(), any()))
                .thenThrow(new GeminiException("Rate limit"));

        String summary = service.generateExecutiveSummary(scan, List.of(f));

        assertEquals("Failed to generate executive summary due to an error.", summary);
    }

    // -----------------------------------------------------------------------
    // Signature determinism tests
    // -----------------------------------------------------------------------
    @Test
    void signature_sameInputProducesSameOutput() {
        Finding f1 = zapFinding(Severity.HIGH, "SQL Injection");
        Finding f2 = zapFinding(Severity.HIGH, "SQL Injection");
        assertEquals(FindingSignature.computeSignature(f1), FindingSignature.computeSignature(f2));
    }

    @Test
    void signature_differentSeverityProducesDifferentOutput() {
        Finding f1 = zapFinding(Severity.HIGH,   "SQL Injection");
        Finding f2 = zapFinding(Severity.MEDIUM, "SQL Injection");
        assertNotEquals(FindingSignature.computeSignature(f1), FindingSignature.computeSignature(f2));
    }

    @Test
    void signature_headerFinding_includesHeaderName() {
        Finding f1 = headerFinding("Missing header: x-frame-options");
        Finding f2 = headerFinding("Missing header: referrer-policy");
        // Different headers → different signatures despite same category+severity+source
        assertNotEquals(FindingSignature.computeSignature(f1), FindingSignature.computeSignature(f2));
    }

    @Test
    void signature_cookieFinding_ignoresCookieName_caresMissingFlags() {
        // Same missing flags, different cookie names → SAME signature
        Finding f1 = cookieFinding("Cookie 'session' is missing attributes: Secure, SameSite");
        Finding f2 = cookieFinding("Cookie 'auth'    is missing attributes: Secure, SameSite");
        assertEquals(FindingSignature.computeSignature(f1), FindingSignature.computeSignature(f2),
                "Same missing flags across different cookies should share cache entry");

        // Different missing flags → different signature
        Finding f3 = cookieFinding("Cookie 'session' is missing attributes: HttpOnly");
        assertNotEquals(FindingSignature.computeSignature(f1), FindingSignature.computeSignature(f3));
    }

    // -----------------------------------------------------------------------
    // Helpers
    // -----------------------------------------------------------------------
    private Finding zapFinding(Severity severity, String category) {
        Finding f = Finding.builder()
                .source(FindingSource.ZAP)
                .category(category)
                .severity(severity)
                .rawDetail("ZAP raw detail for " + category)
                .build();
        f.setId(UUID.randomUUID());
        return f;
    }

    private Finding headerFinding(String rawDetail) {
        Finding f = Finding.builder()
                .source(FindingSource.HEADER)
                .category("Missing Security Header")
                .severity(Severity.LOW)
                .rawDetail(rawDetail)
                .build();
        f.setId(UUID.randomUUID());
        return f;
    }

    private Finding cookieFinding(String rawDetail) {
        Finding f = Finding.builder()
                .source(FindingSource.COOKIE)
                .category("Insecure Cookie")
                .severity(Severity.LOW)
                .rawDetail(rawDetail)
                .build();
        f.setId(UUID.randomUUID());
        return f;
    }

    private ExplanationCache cachedEntry(String signature, String explanation, String remediation) {
        return ExplanationCache.builder()
                .signature(signature)
                .category("Test")
                .explanation(explanation)
                .remediation(remediation)
                .createdAt(java.time.Instant.now())
                .build();
    }
}
