package com.trustdesk.controller;

import com.trustdesk.dto.ApprovalDecisionRequest;
import com.trustdesk.entity.Approval;
import com.trustdesk.entity.ToolActionRequest;
import com.trustdesk.service.ApprovalService;

import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/actions")
public class ApprovalController {

    private final ApprovalService approvalService;

    public ApprovalController(ApprovalService approvalService) {
        this.approvalService = approvalService;
    }

    @PostMapping("/{actionId}/approve")
    public Approval approve(
            @PathVariable Long actionId,
            @RequestBody ApprovalDecisionRequest request
    ) {
        return approvalService.approve(actionId, request);
    }

    @PostMapping("/{actionId}/reject")
    public Approval reject(
            @PathVariable Long actionId,
            @RequestBody ApprovalDecisionRequest request
    ) {
        return approvalService.reject(actionId, request);
    }

    @PostMapping("/{actionId}/execute")
    public ToolActionRequest execute(@PathVariable Long actionId) {
        return approvalService.execute(actionId);
    }
}