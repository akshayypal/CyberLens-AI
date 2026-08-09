package com.cyberlens.scan.dto;

import java.time.ZonedDateTime;
import java.util.UUID;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class ScanHistoryDto {
    private UUID scanId;
    private ZonedDateTime submittedAt;
    private Integer overallScore;
    private String letterGrade;
}
