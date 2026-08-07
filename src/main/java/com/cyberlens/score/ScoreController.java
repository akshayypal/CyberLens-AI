package com.cyberlens.score;

import com.cyberlens.scan.ScanService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;
import java.util.UUID;

/**
 * REST controller exposing the score breakdown for a completed scan.
 * GET /api/scans/{id}/score
 */
@RestController
@RequestMapping("/api/scans")
@RequiredArgsConstructor
public class ScoreController {

    private final ScoreBreakdownRepository scoreBreakdownRepository;
    private final ScanService scanService;

    @GetMapping("/{id}/score")
    @SuppressWarnings("null")
    public ResponseEntity<ScoreResponse> getScore(@PathVariable UUID id) {
        try {
            // Verify the scan exists first (throws IllegalArgumentException if not)
            scanService.getScan(id);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }

        Optional<ScoreBreakdown> breakdown = scoreBreakdownRepository.findById(id);
        if (breakdown.isEmpty()) {
            // Scan exists but scoring not yet complete
            return ResponseEntity.accepted().build();
        }

        return ResponseEntity.ok(ScoreResponse.from(breakdown.get()));
    }
}
