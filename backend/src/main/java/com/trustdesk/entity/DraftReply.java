package com.trustdesk.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.OffsetDateTime;
import java.util.List;

@Entity
@Table(name = "draft_replies")
public class DraftReply {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "draft_id")
    private Long draftId;

    @Column(name = "ticket_id", nullable = false)
    private String ticketId;

    @Column(name = "body", nullable = false, columnDefinition = "TEXT")
    private String body;

    @Column(name = "status", nullable = false)
    private String status = "generated";

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "citations", columnDefinition = "jsonb", nullable = false)
    private List<String> citations;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    // Required by JPA
    public DraftReply() {
    }

    // Constructor for creating drafts
    public DraftReply(
            String ticketId,
            String body,
            List<String> citations
    ) {
        this.ticketId = ticketId;
        this.body = body;
        this.citations = citations;
        this.status = "generated";
        this.createdAt = OffsetDateTime.now();
    }

    // Getters and setters

    public Long getDraftId() {
        return draftId;
    }

    public String getTicketId() {
        return ticketId;
    }

    public void setTicketId(String ticketId) {
        this.ticketId = ticketId;
    }

    public String getBody() {
        return body;
    }

    public void setBody(String body) {
        this.body = body;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public List<String> getCitations() {
        return citations;
    }

    public void setCitations(List<String> citations) {
        this.citations = citations;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }
}