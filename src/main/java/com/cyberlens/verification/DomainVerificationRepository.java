package com.cyberlens.verification;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface DomainVerificationRepository extends JpaRepository<DomainVerification, String> {
}
