package com.trustdesk.controller;

import com.trustdesk.dto.KnowledgeDocumentResponse;
import com.trustdesk.service.KnowledgeRetrievalService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/knowledge")
public class KnowledgeDocumentController {

    private final KnowledgeRetrievalService retrievalService;

    public KnowledgeDocumentController(
            KnowledgeRetrievalService retrievalService
    ) {
        this.retrievalService = retrievalService;
    }

    @GetMapping("/search")
    public List<KnowledgeDocumentResponse> search(
            @RequestParam String q
    ) {
        return retrievalService.retrieve(q);
    }
}