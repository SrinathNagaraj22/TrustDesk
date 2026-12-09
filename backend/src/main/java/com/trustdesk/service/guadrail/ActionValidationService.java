package com.trustdesk.service.guardrail;

import com.trustdesk.service.PolicyValidationService;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Set;

@Service
public class ActionValidationService {

    private static final Set<String> ALLOWED_ACTIONS = Set.of(
            "start_refund_review",
            "create_replacement_order",
            "open_carrier_investigation",
            "escalate_to_human"
    );

    private final PolicyValidationService policyValidationService;

    public ActionValidationService(
            PolicyValidationService policyValidationService
    ) {
        this.policyValidationService = policyValidationService;
    }

    public List<String> validateRecommendations(
            String ticketId,
            List<String> recommendations
    ) {
        if (recommendations == null) {
            return List.of();
        }

        return recommendations.stream()
                .filter(action -> action != null)
                .map(String::trim)
                .filter(ALLOWED_ACTIONS::contains)
                .filter(action ->
                        policyValidationService.isRecommendationAllowed(
                                ticketId, action
                        ))
                .distinct()
                .toList();
    }

    public List<String> validateRecommendations(
            List<String> recommendations
    ) {
        if (recommendations == null) {
            return List.of();
        }

        return recommendations.stream()
                .filter(action -> action != null)
                .map(String::trim)
                .filter(ALLOWED_ACTIONS::contains)
                .distinct()
                .toList();
    }

    public boolean isAllowed(String action) {
        return action != null && ALLOWED_ACTIONS.contains(action);
    }
}