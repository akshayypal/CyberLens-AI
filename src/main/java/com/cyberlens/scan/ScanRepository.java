package com.cyberlens.scan;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

@Repository
public interface ScanRepository extends JpaRepository<Scan, UUID> {
    Page<Scan> findAllByOrderBySubmittedAtDesc(Pageable pageable);
    Page<Scan> findByIsPublicTrueOrderBySubmittedAtDesc(Pageable pageable);
    Page<Scan> findByUserIdOrderBySubmittedAtDesc(UUID userId, Pageable pageable);
    java.util.List<Scan> findByDomainAndStatusOrderBySubmittedAtAsc(String domain, com.cyberlens.common.ScanStatus status);
    java.util.List<Scan> findByStatusIn(java.util.Collection<com.cyberlens.common.ScanStatus> statuses);
}
