package com.trustdesk.dto;

public record ApprovalDecisionRequest(
        Long reviewerId,
        String reason
) {}