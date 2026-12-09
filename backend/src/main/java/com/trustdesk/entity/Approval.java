package com.trustdesk.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "approvals")
public class Approval {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "approval_id")
    private Long approvalId;

    @Column(name = "action_id", nullable = false)
    private Long actionId;

    @Column(name = "reviewer_id")
    private Long reviewerId;

    @Column(name = "decision", nullable = false)
    private String decision;

    @Column(name = "reason")
    private String reason;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    public Approval() {}

    public Approval(Long actionId, Long reviewerId,
                    String decision, String reason) {
        this.actionId = actionId;
        this.reviewerId = reviewerId;
        this.decision = decision;
        this.reason = reason;
        this.createdAt = OffsetDateTime.now();
    }

    public Long getApprovalId() { return approvalId; }
    public Long getActionId() { return actionId; }
    public Long getReviewerId() { return reviewerId; }
    public String getDecision() { return decision; }
    public String getReason() { return reason; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
}