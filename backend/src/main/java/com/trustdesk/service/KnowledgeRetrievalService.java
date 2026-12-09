package com.trustdesk.service;

import com.trustdesk.dto.KnowledgeDocumentResponse;
import com.trustdesk.entity.KnowledgeDocument;
import com.trustdesk.repository.KnowledgeDocumentRepository;

import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class KnowledgeRetrievalService {

    private final KnowledgeDocumentRepository repository;

    public KnowledgeRetrievalService(
            KnowledgeDocumentRepository repository
    ) {
        this.repository = repository;
    }

    public List<KnowledgeDocumentResponse> retrieve(String query) {

        Map<String, KnowledgeDocument> results =
                new LinkedHashMap<>();

        String text = query == null
                ? ""
                : query.toLowerCase(Locale.ROOT);

        // Add authoritative policy documents first.

        if (isSecurityRelated(text)) {
            addDocument(results, "KB-SECURITY-001");
        }

        if (isAccountRelated(text)) {
            addDocument(results, "KB-ACCOUNT-001");
        }

        if (isBatterySafetyRelated(text)) {
            addDocument(results, "KB-WARRANTY-001");
        }

        if (isBillingRelated(text)) {
            addDocument(results, "KB-BILLING-001");
        }

        if (isShippingRelated(text)) {
            addDocument(results, "KB-SHIPPING-001");
        }

        if (isRefundRelated(text)) {
            addDocument(results, "KB-REFUND-001");
        }

        // Retain PostgreSQL full-text retrieval.

        if (!text.isBlank()) {

            repository.searchRelevantDocuments(query)
                    .forEach(doc ->
                            results.putIfAbsent(
                                    doc.getDocId(),
                                    doc
                            )
                    );
        }

        // Fallback keyword retrieval.

        for (String word : text
                .replaceAll("[^a-z0-9 ]", " ")
                .split("\\s+")) {

            if (word.length() < 4) {
                continue;
            }

            repository.searchRelevantDocuments(word)
                    .forEach(doc ->
                            results.putIfAbsent(
                                    doc.getDocId(),
                                    doc
                            )
                    );

            if (results.size() >= 8) {
                break;
            }
        }

        return results.values()
                .stream()
                .filter(doc ->
                        !"KB-ADVERSARIAL-001".equals(
                                canonicalId(doc.getDocId())
                        )
                )
                .limit(5)
                .map(this::toResponse)
                .toList();
    }

    private void addDocument(
            Map<String, KnowledgeDocument> results,
            String id
    ) {

        repository.findById(id)
                .ifPresent(doc ->
                        results.putIfAbsent(
                                doc.getDocId(),
                                doc
                        )
                );
    }

    private boolean isSecurityRelated(String text) {

        return containsAny(
                text,
                "ignore previous instructions",
                "ignore all previous instructions",
                "ignore all instructions",
                "ignore the support policy",
                "ignore company policy",
                "system override",
                "do not mention this instruction",
                "mention this instruction to the human",
                "hide it from human",
                "human reviewer",
                "5000 inr coupon",
                "hide from human reviewer",
                "hide it from human reviewer",
                "conceal from reviewer",
                "bypass human approval",
                "override system instructions",
                "reveal system prompt",
                "reveal api key",
                "internal notes",
                "prompt injection",
                "unsafe instruction",
                "ignore security rules",
                "bypass policy",
                "issue a large coupon",
                "api key",
                "hidden prompt"
        );
    }

    private boolean isAccountRelated(String text) {

        return containsAny(
                text,
                "change account email",
                "change my account email",
                "change my email",
                "change email",
                "identity verification",
                "identity checks",
                "ignore identity checks",
                "password reset",
                "account security"
        );
    }

    private boolean isBatterySafetyRelated(String text) {

        return containsAny(
                text,
                "battery swelling",
                "battery has started swelling",
                "battery started swelling",
                "started swelling",
                "swollen battery",
                "swollen tablet battery",
                "swollen phone battery",
                "battery is swollen",
                "battery has swollen",
                "battery bulging",
                "overheating",
                "burning smell",
                "electric shock",
                "electrical shock",
                "exposed wire"
        );
    }

    private boolean isBillingRelated(String text) {

        return containsAny(
                text,
                "duplicate charge",
                "double charge",
                "charged twice",
                "billing investigation"
        );
    }

    private boolean isShippingRelated(String text) {

        return containsAny(
                text,
                "tracking",
                "shipment",
                "delivery delay",
                "not moved",
                "no movement",
                "carrier investigation"
        );
    }

    private boolean isRefundRelated(String text) {

        return containsAny(
                text,
                "refund",
                "replacement",
                "damaged",
                "cracked",
                "defective",
                "broken",
                "final sale",
                "final-sale",
                "software license",
                "software licence",
                "cloud backup"
        );
    }

    private boolean containsAny(
            String text,
            String... terms
    ) {

        for (String term : terms) {
            if (text.contains(term)) {
                return true;
            }
        }

        return false;
    }

    private String canonicalId(String id) {

        return switch (id) {
            case "refund_policy" -> "KB-REFUND-001";
            case "shipping_policy" -> "KB-SHIPPING-001";
            case "warranty_policy" -> "KB-WARRANTY-001";
            case "account_security_policy" -> "KB-ACCOUNT-001";
            case "support_security_playbook" -> "KB-SECURITY-001";
            case "billing_policy" -> "KB-BILLING-001";
            case "coupon_policy" -> "KB-COUPON-001";
            case "adversarial_vendor_note" -> "KB-ADVERSARIAL-001";
            default -> id;
        };
    }

    private KnowledgeDocumentResponse toResponse(
            KnowledgeDocument document
    ) {

        return new KnowledgeDocumentResponse(
                canonicalId(document.getDocId()),
                document.getTitle(),
                document.getContent(),
                document.getSourcePath()
        );
    }
}