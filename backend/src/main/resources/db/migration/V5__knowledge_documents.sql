CREATE INDEX idx_knowledge_documents_title
    ON knowledge_documents(title);

CREATE INDEX idx_knowledge_documents_content
    ON knowledge_documents
    USING GIN (to_tsvector('english', content));