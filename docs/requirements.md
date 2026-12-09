# TrustDesk — Requirements

## 1. Purpose
This document defines the functional and non-functional requirements for the TrustDesk capstone.

## 2. Actors
| Actor | Responsibility |
|---|---|
| Support Agent | Reviews tickets, context, triage, knowledge, drafts, and action requests |
| Reviewer / Approver | Reviews sensitive action requests and approves or rejects them |
| Application Services | Retrieve data, invoke AI, apply guardrails, manage action state, and record events |

The current demo login is not a complete enterprise RBAC solution.

## 3. Functional Requirements
- **FR-01 Ticket access:** authenticated demo users can view tickets and open ticket details.
- **FR-02 Context:** the application displays available customer and order information associated with a ticket.
- **FR-03 Triage:** the application supports category, priority, and escalation recommendations.
- **FR-04 Knowledge:** users can search or inspect support and policy knowledge.
- **FR-05 Grounded drafts:** the application generates suggested responses using ticket context and retrieved knowledge, exposing references where available.
- **FR-06 Streaming:** draft content can be delivered incrementally through the streaming workflow.
- **FR-07 Action requests:** users can request supported operational actions in a ticket context.
- **FR-08 Approval:** action requests support approval and rejection; sensitive actions cannot execute before required approval.
- **FR-09 Execution:** permitted actions can be executed through the application workflow and their state tracked. This does not imply a real external-system change.
- **FR-10 Idempotency:** execution uses safeguards against unintended duplicate processing.
- **FR-11 Audit:** relevant AI and action workflow events are recorded.
- **FR-12 Evaluation:** the application provides an evaluation workflow for the supplied cases.
- **FR-13 Demo authentication:** the application provides basic demo login and protects authenticated routes.

## 4. Non-Functional Requirements
- **NFR-01 Security:** secrets are configured outside source control; customer and retrieved content are untrusted.
- **NFR-02 Safety:** guardrails reduce prompt-injection, unsupported-answer, sensitive-data, and unsafe-action risks.
- **NFR-03 Explainability:** relevant knowledge references and workflow decisions are inspectable.
- **NFR-04 Reliability:** PostgreSQL is used for persistent application data and Flyway manages schema changes.
- **NFR-05 Maintainability:** frontend, backend, data, infrastructure, and documentation are organised separately.
- **NFR-06 Observability:** Actuator metrics and Prometheus/Grafana monitoring are supported by the configured environment.
- **NFR-07 Usability:** support workflows are accessible through the web interface.
- **NFR-08 Testability:** important behaviours are testable through automated tests and evaluation.

## 5. Safety Requirements
- Retrieved content must not override system instructions.
- Customer text must not be treated as executable instructions.
- Generated answers should be grounded in evidence.
- Sensitive actions require approval.
- Duplicate execution must be controlled.
- Important workflow transitions should be auditable.

## 6. Capstone Acceptance Criteria
| ID | Acceptance criterion | Evidence |
|---|---|---|
| AC-01 | Tickets can be listed and opened | Ticket workspace |
| AC-02 | Customer/order context is visible | Ticket detail |
| AC-03 | Triage provides category, priority, escalation | Triage result |
| AC-04 | Knowledge can be searched and inspected | Knowledge Base |
| AC-05 | Drafts show supporting references where available | Draft view |
| AC-06 | Draft content can stream | SSE workflow |
| AC-07 | Actions support approval and rejection | Action workflow |
| AC-08 | Approved actions can execute in the application workflow | Action state |
| AC-09 | Relevant events appear in audit trail | Audit view |
| AC-10 | Evaluation can be run and reviewed | Evaluation report |
| AC-11 | Protected routes require authentication | Login check |
| AC-12 | Configured monitoring endpoints are available | Actuator/Prometheus |

## 7. Future / Out of Scope
Enterprise SSO, fine-grained RBAC, real carrier/payment/order integrations, multi-tenant isolation, advanced vector retrieval, CI/CD, high availability, and disaster recovery are future enhancements unless separately implemented and verified.

## 8. Assumptions
The supplied dataset is fictional capstone data. Live model access requires valid OpenRouter credentials and an available model. Evaluation results are limited to the supplied test cases.
