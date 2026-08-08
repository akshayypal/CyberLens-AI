package com.cyberlens.verification;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.time.ZonedDateTime;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
@Slf4j
public class VerificationService {

    private final DomainVerificationRepository repository;
    private final RestClient restClient;

    public VerificationService(DomainVerificationRepository repository, RestClient.Builder builder) {
        this.repository = repository;
        this.restClient = builder.build();
    }

    @Transactional
    public String initiateVerification(String domain) {
        String token = UUID.randomUUID().toString();
        
        DomainVerification verification = DomainVerification.builder()
                .domain(domain)
                .verificationToken(token)
                .verifiedAt(null)
                .build();
                
        repository.save(verification);
        return token;
    }

    @Transactional
    public boolean checkVerification(String domain) {
        DomainVerification verification = repository.findById(domain)
                .orElseThrow(() -> new IllegalArgumentException("No verification pending for domain: " + domain));
                
        if (verification.getVerifiedAt() != null) {
            return true; // Already verified
        }

        String expectedTag = "<meta name=\"cyberlens-verification\" content=\"" + verification.getVerificationToken() + "\">";
        
        // Use regex to be more forgiving with attributes order/spacing
        String regex = "<meta\\s+name=[\"']cyberlens-verification[\"']\\s+content=[\"']" + 
                       Pattern.quote(verification.getVerificationToken()) + "[\"']\\s*/?>";
        Pattern pattern = Pattern.compile(regex, Pattern.CASE_INSENSITIVE);

        String url = "http://" + domain;
        
        try {
            String html = restClient.get()
                    .uri(url)
                    .retrieve()
                    .body(String.class);
                    
            if (html != null && pattern.matcher(html).find()) {
                verification.setVerifiedAt(ZonedDateTime.now());
                repository.save(verification);
                log.info("Successfully verified domain: {}", domain);
                return true;
            }
        } catch (Exception e) {
            log.warn("Failed to check verification for domain {}: {}", domain, e.getMessage());
        }
        
        return false;
    }
}
