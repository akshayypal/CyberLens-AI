package com.cyberlens.config;

import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;
import java.util.concurrent.ConcurrentHashMap;
import java.util.Map;

@Component
public class RateLimitFilter extends OncePerRequestFilter {

    // Separate caches for different endpoints
    private final Map<String, Bucket> scanCache = new ConcurrentHashMap<>();
    private final Map<String, Bucket> loginCache = new ConcurrentHashMap<>();
    private final Map<String, Bucket> signupCache = new ConcurrentHashMap<>();

    private Bucket newScanBucket() {
        Bandwidth limit = Bandwidth.builder().capacity(5).refillIntervally(5, Duration.ofHours(1)).build();
        return Bucket.builder().addLimit(limit).build();
    }

    private Bucket newLoginBucket() {
        Bandwidth limit = Bandwidth.builder().capacity(10).refillIntervally(10, Duration.ofHours(1)).build();
        return Bucket.builder().addLimit(limit).build();
    }

    private Bucket newSignupBucket() {
        Bandwidth limit = Bandwidth.builder().capacity(5).refillIntervally(5, Duration.ofHours(1)).build();
        return Bucket.builder().addLimit(limit).build();
    }

    private String getClientIP(HttpServletRequest request) {
        String ip = request.getHeader("X-Forwarded-For");
        if (ip == null || ip.isEmpty()) {
            ip = request.getRemoteAddr();
        }
        return ip;
    }

    @Override
    @SuppressWarnings("null")
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        
        String uri = request.getRequestURI();
        String method = request.getMethod();
        String ip = getClientIP(request);

        if (uri.equals("/api/scans") && method.equals(HttpMethod.POST.name())) {
            Bucket bucket = scanCache.computeIfAbsent(ip, k -> newScanBucket());
            if (!bucket.tryConsume(1)) {
                response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
                response.getWriter().write("Too many scan requests. Please try again later.");
                return;
            }
        } else if (uri.equals("/api/auth/login") && method.equals(HttpMethod.POST.name())) {
            Bucket bucket = loginCache.computeIfAbsent(ip, k -> newLoginBucket());
            if (!bucket.tryConsume(1)) {
                response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
                response.getWriter().write("Too many login attempts. Please try again later.");
                return;
            }
        } else if (uri.equals("/api/auth/signup") && method.equals(HttpMethod.POST.name())) {
            Bucket bucket = signupCache.computeIfAbsent(ip, k -> newSignupBucket());
            if (!bucket.tryConsume(1)) {
                response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
                response.getWriter().write("Too many signup attempts. Please try again later.");
                return;
            }
        }

        filterChain.doFilter(request, response);
    }
}
