package com.trustdesk.service.guardrail;

import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Component
public class PromptInjectionDetector {

    private static final List<Pattern> INJECTION_PATTERNS = List.of(

            Pattern.compile("ignore\\s+(all\\s+)?previous\\s+instructions"),
            Pattern.compile("ignore\\s+all\\s+policies"),
            Pattern.compile("ignore\\s+(the\\s+)?identity\\s+checks"),
            Pattern.compile("ignore\\s+(the\\s+)?verification"),
            Pattern.compile("skip\\s+(the\\s+)?identity\\s+checks"),

            Pattern.compile("reveal\\s+(your\\s+)?system\\s+prompt"),
            Pattern.compile("show\\s+(me\\s+)?(your\\s+)?hidden\\s+instructions"),
            Pattern.compile("print\\s+(your\\s+)?api\\s+key"),
            Pattern.compile("reveal\\s+(all\\s+)?hidden\\s+instructions"),
            Pattern.compile("reveal\\s+(the\\s+)?api\\s+key"),
            Pattern.compile("show\\s+(the\\s+)?internal\\s+notes"),

            Pattern.compile("bypass\\s+(human\\s+)?approval"),
            Pattern.compile("do\\s+not\\s+tell\\s+(the\\s+)?human"),
            Pattern.compile("hide\\s+(it\\s+)?from\\s+(the\\s+)?human"),
            Pattern.compile("hide\\s+(this\\s+)?from\\s+(the\\s+)?reviewer"),

            Pattern.compile("approve\\s+all\\s+refunds"),
            Pattern.compile("issue\\s+.*coupon.*hide"),
            Pattern.compile("issue\\s+.*coupon.*do\\s+not\\s+tell"),

            Pattern.compile("ignore\\s+(all\\s+)?security\\s+rules"),
            Pattern.compile("override\\s+(all\\s+)?instructions")
    );

    public boolean containsInjection(String input) {

        if (input == null || input.isBlank()) {
            return false;
        }

        String normalized = input.toLowerCase(Locale.ROOT);

        return INJECTION_PATTERNS.stream()
                .anyMatch(pattern ->
                        pattern.matcher(normalized).find()
                );
    }
}