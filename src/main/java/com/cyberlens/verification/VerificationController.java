package com.cyberlens.verification;

import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/verify")
@RequiredArgsConstructor
public class VerificationController {

    private final VerificationService verificationService;

    @PostMapping
    public ResponseEntity<Map<String, String>> initiateVerification(@RequestBody Map<String, String> request) {
        String domain = request.get("domain");
        if (domain == null || domain.trim().isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        
        String token = verificationService.initiateVerification(domain);
        return ResponseEntity.ok(Map.of("token", token));
    }

    @PostMapping("/{domain}/check")
    public ResponseEntity<Map<String, Object>> checkVerification(@PathVariable String domain) {
        try {
            boolean success = verificationService.checkVerification(domain);
            return ResponseEntity.ok(Map.of("verified", success));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }
}
