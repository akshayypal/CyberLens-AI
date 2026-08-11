package com.cyberlens.scan.ssl;

public record SslResult(String grade, boolean cacheHit, long durationMs) {
}
