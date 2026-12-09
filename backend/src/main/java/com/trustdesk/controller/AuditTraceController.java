package com.trustdesk.controller;

import com.trustdesk.entity.AgentRunTrace;
import com.trustdesk.service.AuditTraceService;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/traces")
public class AuditTraceController {

    private final AuditTraceService auditTraceService;

    public AuditTraceController(AuditTraceService auditTraceService) {
        this.auditTraceService = auditTraceService;
    }

    @GetMapping
    public List<AgentRunTrace> getAllTraces() {
        return auditTraceService.getAllTraces();
    }

    @GetMapping("/{runId}")
    public AgentRunTrace getTrace(@PathVariable UUID runId) {
        return auditTraceService.getTrace(runId);
    }

    @GetMapping("/ticket/{ticketId}")
    public List<AgentRunTrace> getTicketTraces(
            @PathVariable String ticketId
    ) {
        return auditTraceService.getTicketTraces(ticketId);
    }
}