package com.cyberlens.scan.dto;

import com.cyberlens.common.ScanStatus;
import java.time.ZonedDateTime;
import java.util.UUID;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Data Transfer Object for {@link com.cyberlens.scan.Scan}.
 *
 * This DTO mirrors the fields that are safe to serialize without triggering lazy
 * loading. It intentionally excludes the {@code user} and {@code scoreBreakdown}
 * associations because they are {@code LAZY} and would cause a
 * {@code LazyInitializationException} when Jackson attempts to serialize them
 * outside of an active Hibernate session.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScanDto {
    private UUID id;
    private String url;
    private String domain;
    private boolean domainVerified;
    private ScanStatus status;
    private ZonedDateTime submittedAt;
    private ZonedDateTime completedAt;
    private Integer overallScore;
    private String executiveSummary;
    private boolean isPublic;
    private java.util.Map<String, Object> progress;
}
