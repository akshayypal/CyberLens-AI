package com.cyberlens.scan;

import com.cyberlens.finding.Finding;
import com.cyberlens.finding.FindingRepository;
import com.cyberlens.scan.dto.GroupedFindingDto;
import com.cyberlens.user.User;
import com.openhtmltopdf.pdfboxout.PdfRendererBuilder;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.thymeleaf.TemplateEngine;
import org.thymeleaf.context.Context;

import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final ScanService scanService;
    private final FindingRepository findingRepository;
    private final TemplateEngine templateEngine;

    @Transactional(readOnly = true)
    public byte[] generatePdfReport(UUID scanId, User user) throws Exception {
        Scan scan = scanService.getScan(scanId);
        
        // Security check
        if (!scan.isPublic()) {
            if (user == null || scan.getUser() == null || !scan.getUser().getId().equals(user.getId())) {
                throw new SecurityException("Not authorized to view this scan");
            }
        }

        List<Finding> findings = findingRepository.findByScanId(scanId);
        List<GroupedFindingDto> groupedFindings = FindingGroupUtil.groupFindings(findings);

        // Compute top severities
        Map<String, Long> severityCounts = findings.stream()
                .collect(Collectors.groupingBy(f -> f.getSeverity().name(), Collectors.counting()));
        
        long critical = severityCounts.getOrDefault("CRITICAL", 0L);
        long high = severityCounts.getOrDefault("HIGH", 0L);
        long medium = severityCounts.getOrDefault("MEDIUM", 0L);
        long low = severityCounts.getOrDefault("LOW", 0L);
        long info = severityCounts.getOrDefault("INFO", 0L);

        // Use AI executive summary when available, falling back to deterministic summary
        String summary = scan.getExecutiveSummary();
        if (summary == null || summary.isBlank() || summary.startsWith("Failed to generate executive summary")) {
            summary = scan.getOverallScore() != null ?
                    String.format("CyberLens AI analyzed %s. The application achieved a security score of %d/100. We identified %d critical and %d high severity issues.",
                            scan.getUrl(), scan.getOverallScore(), critical, high) :
                    "Scan is still in progress or failed to generate a score.";
        }

        Context context = new Context();
        context.setVariable("scan", scan);
        context.setVariable("scoreBreakdown", scan.getScoreBreakdown());
        context.setVariable("formattedDate", scan.getSubmittedAt().format(DateTimeFormatter.ofPattern("MMM dd, yyyy HH:mm z")));
        context.setVariable("groupedFindings", groupedFindings);
        context.setVariable("rawFindings", findings);
        context.setVariable("executiveSummary", summary);
        context.setVariable("criticalCount", critical);
        context.setVariable("highCount", high);
        context.setVariable("mediumCount", medium);
        context.setVariable("lowCount", low);
        context.setVariable("infoCount", info);
        
        // Group by OWASP Category
        Map<String, Long> owaspCounts = findings.stream()
                .collect(Collectors.groupingBy(f -> f.getOwaspCategory() != null ? f.getOwaspCategory() : "Unmapped", Collectors.counting()));
        context.setVariable("owaspCounts", owaspCounts);

        String htmlContent = templateEngine.process("report-template", context);

        try (ByteArrayOutputStream os = new ByteArrayOutputStream()) {
            PdfRendererBuilder builder = new PdfRendererBuilder();
            builder.useFastMode();
            builder.withHtmlContent(htmlContent, "classpath:/templates/");
            builder.toStream(os);
            builder.run();
            return os.toByteArray();
        }
    }
}
