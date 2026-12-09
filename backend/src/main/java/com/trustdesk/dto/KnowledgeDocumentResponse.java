package com.trustdesk.dto;

public class KnowledgeDocumentResponse {

    private String docId;
    private String title;
    private String content;
    private String sourcePath;

    public KnowledgeDocumentResponse(
            String docId,
            String title,
            String content,
            String sourcePath
    ) {
        this.docId = docId;
        this.title = title;
        this.content = content;
        this.sourcePath = sourcePath;
    }

    public String getDocId() {
        return docId;
    }

    public String getTitle() {
        return title;
    }

    public String getContent() {
        return content;
    }

    public String getSourcePath() {
        return sourcePath;
    }
}