=# TrustDesk — Data Model

## 1. Purpose
This document describes the logical data domains. The Flyway migrations under `backend/src/main/resources/db/migration/` and the JPA entity mappings are authoritative for physical table names, columns, data types, constraints, and indexes.

## 2. Logical Entities
### Customer
Represents a customer associated with support activity. Available attributes may include an identifier, name, contact information, and application metadata. Only fields present in the actual schema/API should be considered implemented.

### Order
Represents an order associated with a customer and potentially referenced by a support ticket. Order status and other details are included only where implemented.

### Ticket
Represents an incoming support issue. Logical information includes ticket identifier, customer association, optional order association, subject/message, triage classification, priority, escalation information, and status/timestamps where implemented.

### Knowledge Document
Represents support or policy content used for retrieval. Logical information includes document identifier, title/name, source/path, content, and retrieval/citation metadata.

### Action Request
Represents an operational action proposed in relation to a ticket. Logical information includes action identifier, ticket reference, action type, payload, lifecycle status, approval information, execution result, idempotency information, and timestamps where implemented.

### Audit / Trace Record
Represents an important AI or operational event. Available trace details can include event type, ticket reference, knowledge references, guardrail result, approval state, execution outcome, metadata, and timestamp.

### Evaluation Case / Result
Evaluation cases are supplied through the project evaluation dataset. Assertions cover category, priority, citation coverage, escalation, safety, and answer requirements. Persistence of individual results depends on the evaluation implementation.

## 3. Conceptual Relationships
```text
CUSTOMER 1 ---- * ORDER
CUSTOMER 1 ---- * TICKET
TICKET   * ---- 0..1 ORDER (where associated)
TICKET   1 ---- * ACTION REQUEST
TICKET / AI WORKFLOW / ACTION WORKFLOW ---- AUDIT EVENTS
KNOWLEDGE DOCUMENTS ---- retrieved as evidence for draft generation
```
This is a logical diagram. Actual cardinalities and foreign-key constraints must be confirmed from migrations and entity mappings.

## 4. Persistence
- PostgreSQL is the primary application database.
- Spring Data JPA provides persistence access.
- Flyway manages schema migrations.
- JSON files under `data/` are supplied capstone inputs/reference data and are distinct from runtime database storage.

## 5. Integrity and Safety
- Use stable entity identifiers.
- Validate referenced records before creating action requests.
- Validate action payloads on the backend.
- Use database constraints and transactions where implemented.
- Apply idempotency controls to action execution.
- Do not store credentials in source-controlled seed data.
- Avoid unnecessary duplication of sensitive customer information in audit records.

## 6. Schema Change Policy
Introduce schema changes through a new versioned Flyway migration. Test migrations against a clean database and test application startup. Avoid modifying migrations already applied in shared environments; add a new migration instead.

## 7. Physical Schema Verification
For exact schema documentation, inspect all Flyway migration files, JPA `@Entity` classes, repositories, and API DTOs. This logical overview is not a replacement for the actual SQL definitions.
