package com.trustdesk.ai;

public class MockAIProvider implements AIProvider {

    @Override
    public String generate(String prompt) {
        return """
                {
                  "category": "refund",
                  "priority": "medium",
                  "sentiment": "frustrated",
                  "escalation": false,
                  "recommended_actions": ["create_replacement_order"]
                }
                """;
    }
}