package com.trustdesk.controller;

import com.trustdesk.dto.DraftReplyResponse;
import com.trustdesk.service.DraftReplyService;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

@RestController
@RequestMapping("/api/tickets")
public class DraftReplyController {

    private final DraftReplyService draftReplyService;

    public DraftReplyController(DraftReplyService draftReplyService) {
        this.draftReplyService = draftReplyService;
    }

    @PostMapping("/{ticketId}/draft")
    public DraftReplyResponse generateDraft(
            @PathVariable String ticketId
    ) throws Exception {

        return draftReplyService.generateDraft(ticketId);
    }

    @PostMapping(
            value = "/{ticketId}/draft/stream",
            produces = MediaType.TEXT_EVENT_STREAM_VALUE
    )
    public Flux<String> streamDraft(
            @PathVariable String ticketId
    ) {

        return draftReplyService.streamDraft(ticketId);
    }
}