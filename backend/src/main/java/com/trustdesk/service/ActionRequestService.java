package com.trustdesk.service;

import com.trustdesk.dto.CreateActionRequest;
import com.trustdesk.entity.ToolActionRequest;
import com.trustdesk.repository.TicketRepository;
import com.trustdesk.repository.ToolActionRequestRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class ActionRequestService {

    private final ToolActionRequestRepository actionRepository;
    private final TicketRepository ticketRepository;
    private final PolicyValidationService policyValidationService;
    private final AuditTraceService auditTraceService;

    private static final Set<String> ALLOWED_ACTIONS = Set.of(
            "start_refund_review",
            "create_replacement_order",
            "open_carrier_investigation",
            "escalate_to_human"
    );

    public ActionRequestService(
            ToolActionRequestRepository actionRepository,
            TicketRepository ticketRepository,
            PolicyValidationService policyValidationService,
            AuditTraceService auditTraceService
    ) {
        this.actionRepository = actionRepository;
        this.ticketRepository = ticketRepository;
        this.policyValidationService = policyValidationService;
        this.auditTraceService = auditTraceService;
    }

    @Transactional
    public ToolActionRequest createAction(
            String ticketId,
            CreateActionRequest request
    ) {

        if (!ticketRepository.existsById(ticketId)) {
            throw new IllegalArgumentException("Ticket not found");
        }

        if (request.toolName() == null ||
                !ALLOWED_ACTIONS.contains(request.toolName())) {
            throw new IllegalArgumentException("Unsupported action");
        }

        if (request.idempotencyKey() == null ||
                request.idempotencyKey().isBlank()) {
            throw new IllegalArgumentException(
                    "Idempotency key is required"
            );
        }

        Map<String, Object> payload =
                request.payload() == null
                        ? Map.of()
                        : Map.copyOf(request.payload());

        var existing = actionRepository.findByIdempotencyKey(
                request.idempotencyKey()
        );

        if (existing.isPresent()) {

            ToolActionRequest action = existing.get();

            if (!action.getTicketId().equals(ticketId)
                    || !action.getToolName().equals(request.toolName())
                    || !action.getPayload().equals(payload)) {

                throw new IllegalArgumentException(
                        "Idempotency key already belongs to a different request"
                );
            }

            return action;
        }

        String validatedRiskLevel =
                policyValidationService.validate(
                        ticketId,
                        request.toolName(),
                        payload
                );

        ToolActionRequest action = new ToolActionRequest();

        action.setTicketId(ticketId);
        action.setToolName(request.toolName());
        action.setPayload(payload);
        action.setRiskLevel(validatedRiskLevel);
        action.setRequiresHumanApproval(true);
        action.setStatus("requested");
        action.setIdempotencyKey(request.idempotencyKey());
        action.setCreatedAt(OffsetDateTime.now());

        try {

            ToolActionRequest savedAction =
                    actionRepository.saveAndFlush(action);

            auditTraceService.record(
                    ticketId,
                    "ACTION_REQUEST",
                    "SUCCESS",
                    List.of(),
                    List.of(Map.of(
                            "actionId", savedAction.getActionId(),
                            "toolName", savedAction.getToolName(),
                            "status", savedAction.getStatus()
                    )),
                    Map.of(
                            "policyValidated", true,
                            "humanApprovalRequired", true
                    ),
                    Map.of(
                            "actionId", savedAction.getActionId(),
                            "riskLevel", savedAction.getRiskLevel(),
                            "payload", savedAction.getPayload()
                    )
            );

            return savedAction;

        } catch (DataIntegrityViolationException exception) {

            throw new IllegalArgumentException(
                    "Duplicate idempotency key. Retry using the original "
                            + "request or a new key."
            );
        }
    }

    public List<ToolActionRequest> getActions(String ticketId) {

        if (!ticketRepository.existsById(ticketId)) {
            throw new IllegalArgumentException("Ticket not found");
        }

        return actionRepository.findByTicketIdOrderByCreatedAtDesc(ticketId);
    }
}