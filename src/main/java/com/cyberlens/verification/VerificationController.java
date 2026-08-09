package com.cyberlens.verification;

import com.cyberlens.user.User;
import com.cyberlens.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;
import java.util.List;

@RestController
@RequestMapping("/api/domains")
@RequiredArgsConstructor
public class VerificationController {

    private final VerificationService verificationService;
    private final UserRepository userRepository;

    @SuppressWarnings("null")
    private User getCurrentUser() {
        var auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || !auth.isAuthenticated() || auth.getPrincipal().equals("anonymousUser")) {
            return null;
        }
        try {
            String principalStr;
            if (auth.getPrincipal() instanceof org.springframework.security.core.userdetails.UserDetails) {
                principalStr = ((org.springframework.security.core.userdetails.UserDetails) auth.getPrincipal()).getUsername();
            } else {
                principalStr = auth.getPrincipal().toString();
            }
            UUID userId = UUID.fromString(principalStr);
            return userRepository.findById(userId).orElse(null);
        } catch (Exception e) {
            return null;
        }
    }

    @PostMapping("/verify")
    public ResponseEntity<Map<String, String>> initiateVerification(@RequestBody Map<String, String> request) {
        User user = getCurrentUser();
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        String domain = request.get("domain");
        if (domain == null || domain.trim().isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        
        String token = verificationService.initiateVerification(domain, user);
        return ResponseEntity.ok(Map.of("token", token));
    }

    @PostMapping("/verify/{domain}/check")
    public ResponseEntity<Map<String, Object>> checkVerification(@PathVariable String domain) {
        User user = getCurrentUser();
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }

        try {
            boolean success = verificationService.checkVerification(domain, user);
            return ResponseEntity.ok(Map.of("verified", success));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }
    
    @GetMapping
    public ResponseEntity<List<DomainVerification>> getMyDomains() {
        User user = getCurrentUser();
        if (user == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).build();
        }
        return ResponseEntity.ok(verificationService.getDomainsByUser(user));
    }
}
