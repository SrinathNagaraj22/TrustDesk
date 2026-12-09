package com.trustdesk.controller;

import com.trustdesk.entity.ToolActionRequest;
import com.trustdesk.repository.ToolActionRequestRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/actions")
public class GlobalActionController {

    private final ToolActionRequestRepository actionRepository;

    public GlobalActionController(
            ToolActionRequestRepository actionRepository
    ) {
        this.actionRepository = actionRepository;
    }

    @GetMapping
    public List<ToolActionRequest> getAllActions() {
        return actionRepository.findAllByOrderByCreatedAtDesc();
    }
}