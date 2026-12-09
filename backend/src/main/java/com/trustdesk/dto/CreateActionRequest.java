package com.trustdesk.dto;

import java.util.Map;

public record CreateActionRequest(
        String toolName,
        Map<String, Object> payload,
        String riskLevel,
        String idempotencyKey
) {}