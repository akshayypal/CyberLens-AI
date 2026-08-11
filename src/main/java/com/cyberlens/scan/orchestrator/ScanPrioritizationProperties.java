package com.cyberlens.scan.orchestrator;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

import java.util.HashMap;
import java.util.Map;

@Configuration
@ConfigurationProperties(prefix = "scan.prioritization")
@Getter
@Setter
public class ScanPrioritizationProperties {
    private int maxUrls = 50;
    private Map<String, Integer> rules = new HashMap<>();
}
