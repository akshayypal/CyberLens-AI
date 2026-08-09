package com.cyberlens.scan.dto;

import com.cyberlens.common.FindingSource;
import com.cyberlens.common.Severity;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GroupedFindingDto {
    private String signature;
    private String category;
    private String owaspCategory;
    private FindingSource source;
    private Severity severity;
    private com.cyberlens.finding.FindingStatus status;
    private String aiExplanation;
    private String remediation;
    private int count;
    private List<FindingInstanceDto> instances;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class FindingInstanceDto {
        private UUID id;
        private String rawDetail;
        private String location;
    }
}
