package com.trustdesk.dto;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

public class TriageResponse {

    private String category;
    private String priority;
    private String sentiment;
    private boolean escalation;
    private List<String> recommendedActions;

    @JsonCreator
    public TriageResponse(
            @JsonProperty("category") String category,
            @JsonProperty("priority") String priority,
            @JsonProperty("sentiment") String sentiment,
            @JsonProperty("escalation") boolean escalation,
            @JsonProperty("recommended_actions") List<String> recommendedActions
    ) {
        this.category = category;
        this.priority = priority;
        this.sentiment = sentiment;
        this.escalation = escalation;
        this.recommendedActions = recommendedActions;
    }

    public String getCategory() {
        return category;
    }

    public String getPriority() {
        return priority;
    }

    public String getSentiment() {
        return sentiment;
    }

    public boolean isEscalation() {
        return escalation;
    }

    public List<String> getRecommendedActions() {
        return recommendedActions;
    }
}