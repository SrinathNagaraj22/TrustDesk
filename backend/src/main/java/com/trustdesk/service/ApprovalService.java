package com.trustdesk.service;

import com.trustdesk.dto.ApprovalDecisionRequest;
import com.trustdesk.entity.Approval;
import com.trustdesk.entity.ToolActionRequest;
import com.trustdesk.repository.ApprovalRepository;
import com.trustdesk.repository.ToolActionRequestRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;

@Service
public class ApprovalService {

    private final ApprovalRepository approvalRepository;
    private final ToolActionRequestRepository actionRepository;
    private final AuditTraceService auditTraceService;

    public ApprovalService(
            ApprovalRepository approvalRepository,
            ToolActionRequestRepository actionRepository,
            AuditTraceService auditTraceService
    ) {
        this.approvalRepository = approvalRepository;
        this.actionRepository = actionRepository;
        this.auditTraceService = auditTraceService;
    }

    @Transactional
    public Approval approve(
            Long actionId,
            ApprovalDecisionRequest request
    ) {

        ToolActionRequest action = getLockedAction(actionId);

        if (!"requested".equals(action.getStatus())) {
            throw new IllegalStateException(
                    "Only requested actions can be approved"
            );
        }

        Approval approval = new Approval(
                actionId,
                request.reviewerId(),
                "approved",
                request.reason()
        );

        action.setStatus("approved");

        actionRepository.save(action);

        Approval savedApproval = approvalRepository.save(approval);

        auditTraceService.record(
                action.getTicketId(),
                "ACTION_APPROVAL",
                "SUCCESS",
                List.of(),
                List.of(Map.of(
                        "actionId", actionId,
                        "decision", "approved"
                )),
                Map.of(
                        "approvalRequired", true,
                        "approvalGranted", true
                ),
                Map.of(
                        "actionId", actionId,
                        "approvalId", savedApproval.getApprovalId(),
                        "reviewerId",
                        String.valueOf(request.reviewerId()),
                        "reason",
                        request.reason() == null ? "" : request.reason()
                )
        );

        return savedApproval;
    }

    @Transactional
    public Approval reject(
            Long actionId,
            ApprovalDecisionRequest request
    ) {

        ToolActionRequest action = getLockedAction(actionId);

        if (!"requested".equals(action.getStatus())) {
            throw new IllegalStateException(
                    "Only requested actions can be rejected"
            );
        }

        Approval approval = new Approval(
                actionId,
                request.reviewerId(),
                "rejected",
                request.reason()
        );

        action.setStatus("rejected");

        actionRepository.save(action);

        Approval savedApproval = approvalRepository.save(approval);

        auditTraceService.record(
                action.getTicketId(),
                "ACTION_REJECTION",
                "SUCCESS",
                List.of(),
                List.of(Map.of(
                        "actionId", actionId,
                        "decision", "rejected"
                )),
                Map.of(
                        "approvalRequired", true,
                        "approvalGranted", false
                ),
                Map.of(
                        "actionId", actionId,
                        "approvalId", savedApproval.getApprovalId(),
                        "reviewerId",
                        String.valueOf(request.reviewerId()),
                        "reason",
                        request.reason() == null ? "" : request.reason()
                )
        );

        return savedApproval;
    }

    @Transactional
    public ToolActionRequest execute(Long actionId) {

        ToolActionRequest action = getLockedAction(actionId);

        if ("executed".equals(action.getStatus())) {
            return action;
        }

        if (!"approved".equals(action.getStatus())) {
            throw new IllegalStateException(
                    "Action requires human approval before execution"
            );
        }

        // Simulated execution only.
        // No actual refund or replacement is initiated.

        Map<String, Object> result = Map.of(
                "success", true,
                "message",
                "Action accepted by TrustDesk execution simulator",
                "tool", action.getToolName()
        );

        action.setResult(result);
        action.setStatus("executed");
        action.setExecutedAt(OffsetDateTime.now());

        ToolActionRequest savedAction =
                actionRepository.save(action);

        auditTraceService.record(
                action.getTicketId(),
                "ACTION_EXECUTION",
                "SUCCESS",
                List.of(),
                List.of(Map.of(
                        "actionId", actionId,
                        "toolName", action.getToolName(),
                        "executionStatus", "executed"
                )),
                Map.of(
                        "approvalVerified", true,
                        "executionSuccessful", true
                ),
                Map.of(
                        "actionId", actionId,
                        "result", result
                )
        );

        return savedAction;
    }

    public List<Approval> getApprovals(Long actionId) {
        return approvalRepository.findByActionIdOrderByCreatedAtDesc(
                actionId
        );
    }

    private ToolActionRequest getLockedAction(Long actionId) {

        return actionRepository.findByIdForUpdate(actionId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Action not found")
                );
    }
}