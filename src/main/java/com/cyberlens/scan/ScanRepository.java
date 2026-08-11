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

    @org.springframework.data.jpa.repository.Modifying
    @org.springframework.transaction.annotation.Transactional
    @org.springframework.data.jpa.repository.Query(nativeQuery = true, 
        value = "UPDATE scans SET progress = jsonb_set(COALESCE(progress, '{}'::jsonb), string_to_array(:stage, ','), cast(:status as jsonb)) WHERE id = :id")
    void updateProgress(@org.springframework.data.repository.query.Param("id") UUID id, 
                        @org.springframework.data.repository.query.Param("stage") String stage, 
                        @org.springframework.data.repository.query.Param("status") String status);
}
