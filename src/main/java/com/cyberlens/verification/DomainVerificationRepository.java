package com.cyberlens.verification;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DomainVerificationRepository extends JpaRepository<DomainVerification, String> {
    java.util.List<DomainVerification> findByUserId(java.util.UUID userId);
    java.util.Optional<DomainVerification> findByDomainAndUserId(String domain, java.util.UUID userId);
}
