package com.cyberlens.scan.ssl;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Entity
@Table(name = "ssl_cache")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SslCache {

    @Id
    private String domain;

    private String grade;

    private Instant checkedAt;
}
