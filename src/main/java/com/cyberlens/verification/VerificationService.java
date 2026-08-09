package com.cyberlens.verification;

import com.cyberlens.user.User;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import java.time.ZonedDateTime;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.List;

@Service
@Slf4j
public class VerificationService {

    private final DomainVerificationRepository repository;
    private final RestClient restClient;

    public VerificationService(DomainVerificationRepository repository, RestClient.Builder builder) {
        this.repository = repository;
        this.restClient = builder.build();
    }

    @SuppressWarnings("null")
    @Transactional
    public String initiateVerification(String domain, User user) {
        String token = UUID.randomUUID().toString();
        
        DomainVerification verification = repository.findById(domain).orElse(null);
        if (verification != null) {
            // Check if another user owns it and it's verified
            if (verification.getUser() != null && !verification.getUser().getId().equals(user.getId()) && verification.getVerifiedAt() != null) {
                throw new IllegalArgumentException("Domain is already verified by another user");
            }
            verification.setVerificationToken(token);
            verification.setVerifiedAt(null);
            verification.setUser(user);
        } else {
            verification = DomainVerification.builder()
                    .domain(domain)
                    .verificationToken(token)
                    .verifiedAt(null)
                    .user(user)
                    .build();
        }
                
        repository.save(verification);
        return token;
    }

    @Transactional
    public boolean checkVerification(String domain, User user) {
        DomainVerification verification = repository.findByDomainAndUserId(domain, user.getId())
                .orElseThrow(() -> new IllegalArgumentException("No verification pending for domain: " + domain));
                
        if (verification.getVerifiedAt() != null) {
            return true; // Already verified
        }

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
    
    public List<DomainVerification> getDomainsByUser(User user) {
        return repository.findByUserId(user.getId());
    }
}
