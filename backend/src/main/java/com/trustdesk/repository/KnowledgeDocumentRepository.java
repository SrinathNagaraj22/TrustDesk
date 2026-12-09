package com.trustdesk.repository;

import com.trustdesk.entity.KnowledgeDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface KnowledgeDocumentRepository
        extends JpaRepository<KnowledgeDocument, String> {

    @Query(value = """
        SELECT *
        FROM knowledge_documents
        WHERE to_tsvector('english', title || ' ' || content)
              @@ plainto_tsquery('english', :query)
        ORDER BY ts_rank(
            to_tsvector('english', title || ' ' || content),
            plainto_tsquery('english', :query)
        ) DESC
        LIMIT 5
        """, nativeQuery = true)
    List<KnowledgeDocument> searchRelevantDocuments(
            @Param("query") String query
    );
}