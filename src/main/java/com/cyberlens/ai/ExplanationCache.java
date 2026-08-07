package com.cyberlens.ai;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;

/**
 * Cached AI explanation for a logical finding type.
 *
 * The primary key {@code signature} is a SHA-256 hex digest of:
 *   source | category | severity | normalizedKey
 *
 * normalizedKey strips scan-specific noise (e.g., the specific cookie name)
 * while retaining type-identifying detail (e.g., which header is missing,
 * which cookie flags are absent) so different scans with the same logical
 * finding type share a single cache entry.
 */
@Entity
@Table(name = "explanation_cache")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ExplanationCache {

    /** SHA-256 hex (64 chars) — stable across scans for the same finding type. */
    @Id
    @Column(length = 64)
    private String signature;

    @Column(nullable = false)
    private String category;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String explanation;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String remediation;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
}
