package com.trustdesk.service;

import com.trustdesk.entity.AgentRunTrace;
import com.trustdesk.repository.AgentRunTraceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class AuditTraceService {

    private final AgentRunTraceRepository repository;

    public AuditTraceService(AgentRunTraceRepository repository) {
        this.repository = repository;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public AgentRunTrace record(
            String ticketId,
            String runType,
            String status,
            List<String> retrievedDocIds,
            List<Map<String, Object>> toolCalls,
            Map<String, Object> guardrailResults,
            Map<String, Object> metadata
    ) {

        AgentRunTrace trace = new AgentRunTrace();

        trace.setRunId(UUID.randomUUID());
        trace.setTicketId(ticketId);
        trace.setRunType(runType);
        trace.setStatus(status);

        trace.setRetrievedDocIds(
                retrievedDocIds == null ? List.of() : retrievedDocIds
        );

        trace.setToolCalls(
                toolCalls == null ? List.of() : toolCalls
        );

        trace.setGuardrailResults(
                guardrailResults == null ? Map.of() : guardrailResults
        );

        trace.setMetadata(
                metadata == null ? Map.of() : metadata
        );

        trace.setCreatedAt(OffsetDateTime.now());

        return repository.save(trace);
    }

    public List<AgentRunTrace> getAllTraces() {
        return repository.findAllByOrderByCreatedAtDesc();
    }

    public List<AgentRunTrace> getTicketTraces(String ticketId) {
        return repository.findByTicketIdOrderByCreatedAtDesc(ticketId);
    }

    public AgentRunTrace getTrace(UUID runId) {
        return repository.findById(runId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Trace not found")
                );
    }
}