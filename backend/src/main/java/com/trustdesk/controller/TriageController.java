package com.trustdesk.controller;

import com.trustdesk.dto.TriageResponse;
import com.trustdesk.service.TriageService;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/tickets")
public class TriageController {

    private final TriageService triageService;

    public TriageController(TriageService triageService) {
        this.triageService = triageService;
    }

    @PostMapping("/{ticketId}/triage")
    public TriageResponse triage(
            @PathVariable String ticketId
    ) throws Exception {
        return triageService.triage(ticketId);
    }
}