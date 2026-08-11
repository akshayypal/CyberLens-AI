package com.cyberlens.scan.orchestrator;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
@Slf4j
public class ScanProgressEmitter {

    private final Map<UUID, SseEmitter> emitters = new ConcurrentHashMap<>();

    @SuppressWarnings("null")
    public SseEmitter subscribe(UUID scanId) {
        SseEmitter emitter = new SseEmitter(600_000L); // 10 minutes timeout
        emitters.put(scanId, emitter);

        emitter.onCompletion(() -> emitters.remove(scanId));
        emitter.onTimeout(() -> {
            emitter.complete();
            emitters.remove(scanId);
        });
        emitter.onError((e) -> {
            emitter.completeWithError(e);
            emitters.remove(scanId);
        });

        // Send an initial event to establish connection
        try {
            emitter.send(SseEmitter.event().name("INIT").data("Connected"));
        } catch (IOException e) {
            emitter.completeWithError(e);
            emitters.remove(scanId);
        }

        return emitter;
    }

    @SuppressWarnings("null")
    public void emitProgress(UUID scanId, Map<String, Object> progress) {
        SseEmitter emitter = emitters.get(scanId);
        if (emitter != null) {
            try {
                emitter.send(SseEmitter.event()
                        .name("PROGRESS")
                        .data(progress));
            } catch (IOException e) {
                log.warn("Failed to send SSE progress for scan {}: {}", scanId, e.getMessage());
                emitter.completeWithError(e);
                emitters.remove(scanId);
            }
        }
    }
    
    public void complete(UUID scanId) {
        SseEmitter emitter = emitters.get(scanId);
        if (emitter != null) {
            try {
                emitter.send(SseEmitter.event().name("COMPLETED").data("Scan Completed"));
                emitter.complete();
            } catch (IOException e) {
                emitter.completeWithError(e);
            } finally {
                emitters.remove(scanId);
            }
        }
    }
}
