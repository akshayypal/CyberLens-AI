package com.cyberlens.score;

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
@Table(name = "score_breakdown")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScoreBreakdown {

    @Id
    @Column(name = "scan_id")
    private UUID id;

    @OneToOne
    @MapsId
    @JoinColumn(name = "scan_id")
    @JsonIgnore
    private Scan scan;

    @Column(name = "vulnerability_score")
    private Integer vulnerabilityScore;

    @Column(name = "ssl_score")
    private Integer sslScore;

    @Column(name = "header_score")
    private Integer headerScore;

    @Column(name = "cookie_score")
    private Integer cookieScore;
}
