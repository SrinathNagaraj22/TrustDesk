package com.trustdesk.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.Map;

@Entity
@Table(name = "tool_action_requests")
public class ToolActionRequest {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "action_id")
    private Long actionId;

    @Column(name = "ticket_id", nullable = false)
    private String ticketId;

    @Column(name = "tool_name", nullable = false)
    private String toolName;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "payload", columnDefinition = "jsonb", nullable = false)
    private Map<String, Object> payload;

    @Column(name = "risk_level")
    private String riskLevel;

    @Column(name = "requires_human_approval", nullable = false)
    private boolean requiresHumanApproval = true;

    @Column(name = "status", nullable = false)
    private String status = "requested";

    @Column(name = "idempotency_key", nullable = false, unique = true)
    private String idempotencyKey;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "result", columnDefinition = "jsonb")
    private Map<String, Object> result;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "executed_at")
    private OffsetDateTime executedAt;

    public ToolActionRequest() {}

    public Long getActionId() { return actionId; }
    public String getTicketId() { return ticketId; }
    public String getToolName() { return toolName; }
    public Map<String, Object> getPayload() { return payload; }
    public String getRiskLevel() { return riskLevel; }
    public boolean isRequiresHumanApproval() { return requiresHumanApproval; }
    public String getStatus() { return status; }
    public String getIdempotencyKey() { return idempotencyKey; }
    public Map<String, Object> getResult() { return result; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public OffsetDateTime getExecutedAt() { return executedAt; }

    public void setTicketId(String ticketId) { this.ticketId = ticketId; }
    public void setToolName(String toolName) { this.toolName = toolName; }
    public void setPayload(Map<String, Object> payload) { this.payload = payload; }
    public void setRiskLevel(String riskLevel) { this.riskLevel = riskLevel; }
    public void setRequiresHumanApproval(boolean value) {
        this.requiresHumanApproval = value;
    }
    public void setStatus(String status) { this.status = status; }
    public void setIdempotencyKey(String key) { this.idempotencyKey = key; }
    public void setResult(Map<String, Object> result) { this.result = result; }
    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }
    public void setExecutedAt(OffsetDateTime executedAt) {
        this.executedAt = executedAt;
    }
}