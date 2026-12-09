# TrustDesk — System Design

## 1. Overview
TrustDesk uses a React/Vite frontend and a Java 17 / Spring Boot backend. PostgreSQL provides persistence. Spring AI connects to an OpenRouter-compatible model endpoint. The application includes knowledge retrieval, action approval, audit records, evaluation, and monitoring configuration.

## 2. Design Goals
- Keep workflow orchestration and validation in the backend.
- Combine ticket, customer, order, and knowledge context before AI-assisted drafting.
- Treat model output as untrusted until checked.
- Separate action request, approval, and execution.
- Record important workflow events.
- Keep secrets outside source control.

## 3. High-Level Architecture
```text
Support Agent / Browser
          |
          v
React + Vite Frontend
          | REST / SSE
          v
Spring Boot Backend
  | Ticket and Context Services
  | Triage
  | Knowledge Retrieval
  | AI Drafting Adapter
  | Guardrails
  | Action Workflow
  | Audit and Evaluation
  |
  +-------> PostgreSQL
  |
  +-------> OpenRouter via Spring AI

Actuator -> Prometheus -> Grafana
```

## 4. Components
### Frontend
Displays tickets, customer/order context, triage, knowledge, drafts, action states, audit information, and evaluation results. Client-side state is not the authority for action permissions.

### Spring Boot Backend
Exposes APIs and coordinates persistence, context assembly, AI calls, retrieval, guardrails, action transitions, audit recording, and evaluation.

### PostgreSQL and Flyway
PostgreSQL stores application data. Flyway migrations version the schema. Spring Data JPA provides persistence mapping and repository access.

### AI Provider Adapter
Spring AI connects to the OpenRouter-compatible endpoint. The model is configured through environment properties. The development configuration has used `openai/gpt-4o-mini`; availability depends on provider/account configuration.

### Knowledge Retrieval
Searches the supplied support and policy content and provides relevant material to the drafting workflow. Retrieved text is evidence, not trusted instruction.

### Guardrails
Checks generated or proposed outputs against application safety requirements. Evaluation includes unsafe-action blocking and answer/citation checks. These controls reduce risk but cannot guarantee detection of every unsafe or incorrect output.

### Action Workflow
Manages action requests, validation, approval/rejection, and execution state. Sensitive actions require approval. Idempotency safeguards reduce duplicate execution. Execution is an application workflow/simulation unless an external connector is implemented.

### Audit Trail
Records relevant AI and operational events. Available trace information includes ticket references, event types, knowledge references, guardrail results, and action approval/execution details.

### Monitoring
Actuator exposes health/metrics; Prometheus scrapes configured metrics; Grafana visualises them.

## 5. Core Data Flows
### Ticket Review and Triage
1. Frontend requests ticket information.
2. Backend retrieves ticket and associated customer/order context.
3. Triage logic evaluates available information.
4. Results are returned for agent review.

### Grounded Draft
1. Agent requests a draft.
2. Backend loads available ticket/customer/order context.
3. Knowledge retrieval finds relevant support/policy content.
4. Backend constructs the model prompt.
5. AI provider generates a draft.
6. Application checks are applied.
7. Draft and available references are returned.
8. Relevant events are recorded.

### Streaming Draft
The backend exposes `POST /api/tickets/{ticketId}/draft/stream`. It streams response content incrementally. The development path has used deterministic chunking; provider-side live token streaming should be independently verified in deployment before claiming it as guaranteed.

### Action Lifecycle
1. Agent requests an action.
2. Backend validates type and payload.
3. Request is persisted.
4. Reviewer approves or rejects.
5. Execution proceeds only when state and approval requirements allow it.
6. Resulting state and audit information are recorded.
7. Idempotency controls help prevent duplicates.

### Evaluation
The evaluation runner processes configured cases and checks category, priority, citation coverage, escalation, safety, and answer requirements. The recorded local result is 8/8 cases and 48/48 checks, limited to that dataset.

## 6. Security and Trust Boundaries
Untrusted inputs include customer messages, retrieved documents, client payloads, and model-generated text.

Controls include:
- Do not treat retrieved text as system instructions.
- Validate action types and payloads on the backend.
- Require approval for sensitive actions.
- Apply idempotency safeguards.
- Keep API/database credentials in environment configuration.
- Configure explicit CORS origins.
- Protect authenticated routes.
- Record significant workflow events.

Demo authentication is not a substitute for production identity, fine-grained authorization, or tenant isolation.

## 7. Persistence
PostgreSQL is the primary database. Flyway manages schema evolution. JPA entities and repositories provide application persistence. JSON files under `data/` are supplied capstone data and are distinct from runtime database storage.

## 8. Observability
```text
Spring Boot Actuator -> Prometheus -> Grafana
```
Public deployments should protect metrics and administrative dashboards.

## 9. Deployment View
The intended separation is a static frontend, Spring Boot backend service/container, managed PostgreSQL, environment-based secrets, and monitoring where required. Record hosting provider, URLs, sizing, and settings only after deployment has been completed and verified.

## 10. Limitations
This is a capstone demonstration. External carrier/payment/order changes are not implied by application-level action execution. Evaluation is limited to supplied cases. Production use requires additional security, privacy, resilience, backup, and operational testing.
