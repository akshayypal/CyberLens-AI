package com.cyberlens.ai;

public record EnrichmentMetrics(int cacheHits, int apiCalls, int failures, long durationMs) {
}
