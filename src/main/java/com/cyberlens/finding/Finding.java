package com.cyberlens.finding;

import com.cyberlens.common.FindingSource;
import com.cyberlens.common.Severity;
import com.cyberlens.scan.Scan;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
import lombok.AllArgsConstructor;
import lombok.Builder;
import com.fasterxml.jackson.annotation.JsonIgnore;

import java.util.UUID;

@Entity
@Table(name = "findings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Finding {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "scan_id", nullable = false)
    @JsonIgnore
    private Scan scan;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 50)
    private FindingSource source;

    @Column(nullable = false)
    private String category;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 50)
    private Severity severity;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private FindingStatus status = FindingStatus.OPEN;

    @Column(name = "owasp_category", length = 100)
    private String owaspCategory;

    @Column(name = "raw_detail", columnDefinition = "TEXT")
    private String rawDetail;

    @Column(name = "ai_explanation", columnDefinition = "TEXT")
    private String aiExplanation;

    @Column(columnDefinition = "TEXT")
    private String remediation;

    @Column(columnDefinition = "TEXT")
    private String location;
}
