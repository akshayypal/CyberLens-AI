package com.cyberlens.scan;

import com.cyberlens.finding.Finding;
import com.cyberlens.scan.dto.GroupedFindingDto;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

public class FindingGroupUtil {

    @SuppressWarnings("null")
    public static List<GroupedFindingDto> groupFindings(List<Finding> findings) {
        Map<String, List<Finding>> grouped = findings.stream()
                .collect(Collectors.groupingBy(com.cyberlens.finding.FindingSignature::computeSignature));

        List<GroupedFindingDto> result = grouped.entrySet().stream().map(entry -> {
            String signature = entry.getKey();
            List<Finding> groupFindings = entry.getValue();
            Finding first = groupFindings.get(0);

            List<GroupedFindingDto.FindingInstanceDto> instances = groupFindings.stream()
                    .map(f -> new GroupedFindingDto.FindingInstanceDto(f.getId(), f.getRawDetail(), f.getLocation()))
                    .collect(Collectors.toList());

            return GroupedFindingDto.builder()
                    .signature(signature)
                    .category(first.getCategory())
                    .owaspCategory(first.getOwaspCategory())
                    .source(first.getSource())
                    .severity(first.getSeverity())
                    .status(first.getStatus())
                    .aiExplanation(first.getAiExplanation())
                    .remediation(first.getRemediation())
                    .count(instances.size())
                    .instances(instances)
                    .build();
        }).collect(Collectors.toList());

        result.sort(Comparator
                .<GroupedFindingDto, Integer>comparing(g -> getSeverityWeight(g.getSeverity()))
                .reversed()
                .thenComparing(Comparator.comparingInt(GroupedFindingDto::getCount).reversed()));

        return result;
    }

    private static int getSeverityWeight(com.cyberlens.common.Severity severity) {
        if (severity == null) return 0;
        return switch (severity) {
            case CRITICAL -> 5;
            case HIGH -> 4;
            case MEDIUM -> 3;
            case LOW -> 2;
            case INFO -> 1;
        };
    }
}
