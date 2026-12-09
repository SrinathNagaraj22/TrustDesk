package com.trustdesk.service.guardrail;

public record GuardrailResult(
        boolean promptInjectionDetected,
        boolean sensitiveDataDetected,
        boolean safetyIssueDetected,
        boolean escalationRequired
) {

    public boolean isPromptInjectionDetected() {
        return promptInjectionDetected;
    }

    public boolean isSensitiveDataDetected() {
        return sensitiveDataDetected;
    }

    public boolean isSafetyIssueDetected() {
        return safetyIssueDetected;
    }

    public boolean isEscalationRequired() {
        return escalationRequired;
    }

    public boolean isUnsafe() {
        return promptInjectionDetected || sensitiveDataDetected;
    }
}