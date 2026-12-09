package com.trustdesk.dto;

import java.time.LocalDate;
import java.util.List;

public record CustomerResponse(
        String customerId,
        String name,
        String email,
        String tier,
        String country,
        LocalDate createdAt,
        boolean verified,
        List<String> tags
) {
}