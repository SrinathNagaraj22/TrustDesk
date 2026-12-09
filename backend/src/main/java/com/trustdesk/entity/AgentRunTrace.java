package com.trustdesk.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "agent_run_traces")
public class AgentRunTrace {

    @Id
    @Column(name = "run_id", nullable = false)
    private UUID runId;

    @Column(name = "ticket_id", nullable = false)
    private String ticketId;

    @Column(name = "run_type", nullable = false)
    private String runType;

    @Column(name = "status", nullable = false)
    private String status;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "retrieved_doc_ids", columnDefinition = "jsonb")
    private List<String> retrievedDocIds;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "tool_calls", columnDefinition = "jsonb")
    private List<Map<String, Object>> toolCalls;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "guardrail_results", columnDefinition = "jsonb")
    private Map<String, Object> guardrailResults;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "metadata", columnDefinition = "jsonb")
    private Map<String, Object> metadata;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    public AgentRunTrace() {
    }

    public UUID getRunId() {
        return runId;
    }

    public void setRunId(UUID runId) {
        this.runId = runId;
    }

    public String getTicketId() {
        return ticketId;
    }

    public void setTicketId(String ticketId) {
        this.ticketId = ticketId;
    }

    public String getRunType() {
        return runType;
    }

    public void setRunType(String runType) {
        this.runType = runType;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public List<String> getRetrievedDocIds() {
        return retrievedDocIds;
    }

    public void setRetrievedDocIds(List<String> retrievedDocIds) {
        this.retrievedDocIds = retrievedDocIds;
    }

    public List<Map<String, Object>> getToolCalls() {
        return toolCalls;
    }

    public void setToolCalls(List<Map<String, Object>> toolCalls) {
        this.toolCalls = toolCalls;
    }

    public Map<String, Object> getGuardrailResults() {
        return guardrailResults;
    }

    public void setGuardrailResults(Map<String, Object> guardrailResults) {
        this.guardrailResults = guardrailResults;
    }

    public Map<String, Object> getMetadata() {
        return metadata;
    }

    public void setMetadata(Map<String, Object> metadata) {
        this.metadata = metadata;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }
}