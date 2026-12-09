package com.trustdesk.dto;

import java.util.List;

public class DraftReplyResponse {

    private String draft;
    private List<String> citations;

    public DraftReplyResponse(String draft, List<String> citations) {
        this.draft = draft;
        this.citations = citations;
    }

    public String getDraft() {
        return draft;
    }

    public List<String> getCitations() {
        return citations;
    }
}