package com.cyberlens.scan.orchestrator;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Component
@Slf4j
public class UrlPrioritizer {

    private final ScanPrioritizationProperties properties;
    private final List<Rule> compiledRules;

    public UrlPrioritizer(ScanPrioritizationProperties properties) {
        this.properties = properties;
        this.compiledRules = properties.getRules().entrySet().stream()
                .map(entry -> new Rule(entry.getKey(), entry.getValue()))
                .collect(Collectors.toList());
    }

    @SuppressWarnings("null")
    public PrioritizationResult prioritize(List<String> urls) {
        if (urls == null || urls.isEmpty()) {
            return new PrioritizationResult(List.of(), List.of());
        }

        List<ScoredUrl> scoredUrls = new ArrayList<>();
        for (String url : urls) {
            int score = calculateScore(url);
            scoredUrls.add(new ScoredUrl(url, score));
        }

        scoredUrls.sort(Comparator.comparingInt(ScoredUrl::getScore).reversed());

        int limit = properties.getMaxUrls();
        List<String> included = scoredUrls.stream()
                .limit(limit)
                .map(ScoredUrl::getUrl)
                .collect(Collectors.toList());

        List<String> excluded = scoredUrls.stream()
                .skip(limit)
                .map(ScoredUrl::getUrl)
                .collect(Collectors.toList());

        log.info("URL Prioritization Complete. Included {} URLs, Excluded {} URLs based on max-urls limit of {}.",
                included.size(), excluded.size(), limit);

        for (ScoredUrl su : scoredUrls) {
            if (included.contains(su.getUrl())) {
                log.info("INCLUDED (Score: {}): {}", su.getScore(), su.getUrl());
            } else {
                log.info("EXCLUDED (Score: {}): {}", su.getScore(), su.getUrl());
            }
        }

        return new PrioritizationResult(included, excluded);
    }

    private int calculateScore(String url) {
        int score = 0;
        for (Rule rule : compiledRules) {
            if (rule.matches(url)) {
                score += rule.getPoints();
            }
        }
        return score;
    }

    private static class Rule {
        private final Pattern pattern;
        private final int points;

        public Rule(String patternString, int points) {
            this.points = points;
            // Convert simple wildcard strings like "/admin*" to regex ".*\/admin.*"
            String regex = ".*" + patternString.replace("*", ".*") + ".*";
            this.pattern = Pattern.compile(regex, Pattern.CASE_INSENSITIVE);
        }

        public boolean matches(String url) {
            return pattern.matcher(url).matches();
        }

        public int getPoints() {
            return points;
        }
    }

    public static class PrioritizationResult {
        private final List<String> includedUrls;
        private final List<String> excludedUrls;

        public PrioritizationResult(List<String> includedUrls, List<String> excludedUrls) {
            this.includedUrls = includedUrls;
            this.excludedUrls = excludedUrls;
        }

        public List<String> getIncludedUrls() {
            return includedUrls;
        }

        public List<String> getExcludedUrls() {
            return excludedUrls;
        }
    }

    private static class ScoredUrl {
        private final String url;
        private final int score;

        public ScoredUrl(String url, int score) {
            this.url = url;
            this.score = score;
        }

        public String getUrl() {
            return url;
        }

        public int getScore() {
            return score;
        }
    }
}
