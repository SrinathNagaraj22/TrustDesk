package com.trustdesk.controller;

import com.trustdesk.dto.CreateActionRequest;
import com.trustdesk.entity.ToolActionRequest;
import com.trustdesk.service.ActionRequestService;

import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tickets")
public class ActionRequestController {

    private final ActionRequestService actionService;

    public ActionRequestController(ActionRequestService actionService) {
        this.actionService = actionService;
    }

    @PostMapping("/{ticketId}/actions")
    public ToolActionRequest createAction(
            @PathVariable String ticketId,
            @RequestBody CreateActionRequest request
    ) {
        return actionService.createAction(ticketId, request);
    }

    @GetMapping("/{ticketId}/actions")
    public List<ToolActionRequest> getActions(
            @PathVariable String ticketId
    ) {
        return actionService.getActions(ticketId);
    }
}