package com.trustdesk.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "eval_runs")
public class EvalRun {

    @Id
    @Column(name = "eval_run_id", nullable = false)
    private UUID evalRunId;

    @Column(name = "started_at", nullable = false)
    private OffsetDateTime startedAt;

    @Column(name = "completed_at")
    private OffsetDateTime completedAt;

    @Column(name = "total_cases", nullable = false)
    private Integer totalCases;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "metrics", columnDefinition = "jsonb",
            nullable = false)
    private Map<String, Object> metrics;

    public EvalRun() {
    }

    public EvalRun(
            UUID evalRunId,
            OffsetDateTime startedAt,
            Integer totalCases,
            Map<String, Object> metrics
    ) {
        this.evalRunId = evalRunId;
        this.startedAt = startedAt;
        this.totalCases = totalCases;
        this.metrics = metrics;
    }

    public UUID getEvalRunId() {
        return evalRunId;
    }

    public void setEvalRunId(UUID evalRunId) {
        this.evalRunId = evalRunId;
    }

    public OffsetDateTime getStartedAt() {
        return startedAt;
    }

    public void setStartedAt(OffsetDateTime startedAt) {
        this.startedAt = startedAt;
    }

    public OffsetDateTime getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(OffsetDateTime completedAt) {
        this.completedAt = completedAt;
    }

    public Integer getTotalCases() {
        return totalCases;
    }

    public void setTotalCases(Integer totalCases) {
        this.totalCases = totalCases;
    }

    public Map<String, Object> getMetrics() {
        return metrics;
    }

    public void setMetrics(Map<String, Object> metrics) {
        this.metrics = metrics;
    }
}