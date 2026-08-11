package com.cyberlens.scan.orchestrator;

import org.junit.jupiter.api.Test;
import java.util.List;
import java.util.Map;
import static org.junit.jupiter.api.Assertions.*;

public class UrlPrioritizerTest {

    @Test
    public void testPrioritizationRules() {
        ScanPrioritizationProperties props = new ScanPrioritizationProperties();
        props.setMaxUrls(3);
        props.setRules(Map.of(
            "/admin*", 30,
            "/api/*", 25,
            "/static/*", -20
        ));

        UrlPrioritizer prioritizer = new UrlPrioritizer(props);

        List<String> discovered = List.of(
            "http://example.com/",
            "http://example.com/static/style.css",
            "http://example.com/admin/login",
            "http://example.com/api/v1/users",
            "http://example.com/about"
        );

        UrlPrioritizer.PrioritizationResult result = prioritizer.prioritize(discovered);
        
        List<String> included = result.getIncludedUrls();
        List<String> excluded = result.getExcludedUrls();

        // 3 max URLs allowed.
        // Scores:
        // /admin/login = 30
        // /api/v1/users = 25
        // / = 0
        // /about = 0
        // /static/style.css = -20

        assertEquals(3, included.size());
        assertEquals("http://example.com/admin/login", included.get(0));
        assertEquals("http://example.com/api/v1/users", included.get(1));
        
        // Either / or /about will be 3rd because both have 0.
        assertTrue(included.contains("http://example.com/") || included.contains("http://example.com/about"));

        assertEquals(2, excluded.size());
        assertTrue(excluded.contains("http://example.com/static/style.css"));
    }
}
