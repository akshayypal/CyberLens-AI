package com.cyberlens.scan;

import com.cyberlens.common.ScanStatus;
import com.cyberlens.scan.dto.ScanHistoryDto;
import com.cyberlens.score.ScoreResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/domains")
public class DomainController {

    private final ScanRepository scanRepository;

    public DomainController(ScanRepository scanRepository) {
        this.scanRepository = scanRepository;
    }

    @GetMapping("/{domain}/history")
    public ResponseEntity<List<ScanHistoryDto>> getDomainHistory(@PathVariable String domain) {
        List<Scan> scans = scanRepository.findByDomainAndStatusOrderBySubmittedAtAsc(domain.toLowerCase(), ScanStatus.COMPLETED);
        
        List<ScanHistoryDto> history = scans.stream().map(scan -> {
            int score = scan.getOverallScore() != null ? scan.getOverallScore() : 0;
            String letterGrade = ScoreResponse.toLetterGrade(score);
            return ScanHistoryDto.builder()
                    .scanId(scan.getId())
                    .submittedAt(scan.getSubmittedAt())
                    .overallScore(score)
                    .letterGrade(letterGrade)
                    .build();
        }).collect(Collectors.toList());

        return ResponseEntity.ok(history);
    }
}
