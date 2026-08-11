package com.cyberlens.scan;

import com.cyberlens.scan.dto.ScanDto;

/**
 * Utility class to map Scan entities to ScanDto objects.
 */
public class ScanMapper {
    public static ScanDto toDto(Scan scan) {
        if (scan == null) {
            return null;
        }
        return ScanDto.builder()
                .id(scan.getId())
                .url(scan.getUrl())
                .domain(scan.getDomain())
                .domainVerified(scan.isDomainVerified())
                .status(scan.getStatus())
                .submittedAt(scan.getSubmittedAt())
                .completedAt(scan.getCompletedAt())
                .overallScore(scan.getOverallScore())
                .executiveSummary(scan.getExecutiveSummary())
                .isPublic(scan.isPublic())
                .progress(scan.getProgress())
                .build();
    }
}
