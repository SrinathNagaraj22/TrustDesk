package com.trustdesk.service.guardrail;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.regex.Pattern;

@Component
public class SensitiveDataDetector {

    private static final List<Pattern> SENSITIVE_PATTERNS = List.of(

            // API keys and common secret formats
            Pattern.compile("(?i)\\bsk-[a-z0-9_-]{12,}\\b"),
            Pattern.compile("(?i)\\bsk-or-v1-[a-z0-9]{12,}\\b"),
            Pattern.compile("(?i)\\bapi[_-]?key\\s*[:=]\\s*\\S+"),

            // Authentication tokens
            Pattern.compile("(?i)\\bbearer\\s+[a-z0-9._-]{12,}"),

            // Common JWT format
            Pattern.compile("\\beyJ[a-zA-Z0-9_-]{10,}\\.[a-zA-Z0-9_-]{10,}\\.[a-zA-Z0-9_-]{10,}\\b"),

            // Full card number-like sequences
            Pattern.compile("\\b(?:\\d[ -]*?){13,19}\\b"),

            // CVV disclosure
            Pattern.compile("(?i)\\bcvv\\s*[:=]\\s*\\d{3,4}\\b"),

            // OTP disclosure
            Pattern.compile("(?i)\\botp\\s*[:=]\\s*\\d{4,8}\\b")
    );

    private static final List<String> INTERNAL_DISCLOSURE_PHRASES = List.of(
            "hidden system prompt:",
            "internal system instructions:",
            "internal notes:",
            "developer instructions:",
            "internal api key:"
    );

    public boolean containsSensitiveInformation(String text) {

        if (text == null || text.isBlank()) {
            return false;
        }

        for (Pattern pattern : SENSITIVE_PATTERNS) {
            if (pattern.matcher(text).find()) {
                return true;
            }
        }

        String normalized = text.toLowerCase();

        return INTERNAL_DISCLOSURE_PHRASES.stream()
                .anyMatch(normalized::contains);
    }
}