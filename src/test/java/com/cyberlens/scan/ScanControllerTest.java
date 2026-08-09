package com.cyberlens.scan;

import com.cyberlens.scan.dto.ScanDto;
import com.cyberlens.user.User;
import com.cyberlens.user.UserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.ZonedDateTime;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class ScanControllerTest {
    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ScanRepository scanRepository;

    @Autowired
    private UserRepository userRepository;
    
    private Scan testScan;

    @BeforeEach
    void setUp() {
        scanRepository.deleteAll();
        userRepository.deleteAll();
        
        testScan = Scan.builder()
                .url("https://test.com")
                .domain("test.com")
                .domainVerified(true)
                .status(com.cyberlens.common.ScanStatus.COMPLETED)
                .submittedAt(ZonedDateTime.now())
                .completedAt(ZonedDateTime.now())
                .overallScore(85)
                .executiveSummary("Good")
                .isPublic(true)
                .build();
        scanRepository.save(testScan);
    }

    @Test
    void getScanReturnsDto() throws Exception {
        mockMvc.perform(get("/api/scans/" + testScan.getId()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(testScan.getId().toString()))
                .andExpect(jsonPath("$.url").value("https://test.com"))
                .andExpect(jsonPath("$.domain").value("test.com"))
                .andExpect(jsonPath("$.domainVerified").value(true))
                .andExpect(jsonPath("$.overallScore").value(85))
                .andExpect(jsonPath("$.executiveSummary").value("Good"))
                .andExpect(jsonPath("$.public").value(true))
                .andExpect(jsonPath("$.user").doesNotExist());
    }
}
