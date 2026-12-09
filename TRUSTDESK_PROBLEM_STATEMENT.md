# TrustDesk — Problem Statement

## 1. Product Overview
TrustDesk is an AI-powered support operations application designed to help support teams handle tickets efficiently, consistently, and safely. It combines ticket information, customer and order context, company knowledge, AI-assisted analysis, operational action recommendations, human approval, and audit records.

## 2. Problem
Support teams often work across disconnected ticketing systems, customer records, order information, and policy documents. This creates several challenges:
- Agents spend time searching for relevant customer, order, and policy information.
- Ticket categorisation, priority assignment, and escalation may be inconsistent.
- Generic AI systems can generate unsupported answers or ignore company policy.
- Customer messages and retrieved documents may contain malicious or misleading instructions.
- AI systems may recommend consequential actions without appropriate review.
- Teams may lack a clear record of the context and controls behind an AI-assisted decision.

## 3. Proposed Solution
TrustDesk combines:
1. AI-assisted ticket triage for category, priority, and escalation.
2. Customer, order, and ticket context.
3. Retrieval of relevant support and policy knowledge.
4. Grounded suggested responses with knowledge references.
5. Operational action recommendations.
6. Human approval for sensitive actions.
7. Audit records for significant AI and action workflow events.
8. Evaluation of classification, citations, escalation, safety, and answer requirements.

## 4. Goals
- Reduce the effort required to understand a ticket.
- Improve consistency of ticket classification and prioritisation.
- Ground suggested responses in available company knowledge.
- Make supporting references visible.
- Prevent unapproved sensitive actions from executing.
- Make important workflow events reviewable.
- Provide repeatable evaluation of key behaviours.

## 5. Non-Goals
The capstone does not claim to provide:
- A fully autonomous customer-service platform.
- Complete enterprise identity and role management.
- Guaranteed correctness for every AI-generated answer.
- Real carrier, payment, or order-management changes unless a real connector is implemented.
- A replacement for human judgement in sensitive cases.
- Universal accuracy based on a small evaluation set.

## 6. Primary Users
**Support Agent:** reviews tickets, customer/order context, triage, knowledge, suggested responses, and action requests.

**Reviewer / Approver:** reviews sensitive action requests and approves or rejects them through the application's workflow.

The current demonstration uses basic demo authentication and should not be described as full enterprise RBAC.

## 7. Core Workflow
1. Agent opens a ticket.
2. TrustDesk displays available ticket, customer, and order context.
3. Ticket triage recommends category, priority, and escalation.
4. Relevant knowledge is retrieved.
5. A suggested response is generated with available supporting references.
6. Agent reviews the draft.
7. If appropriate, an operational action is requested.
8. Sensitive actions pass through approval.
9. The application records the action state and relevant audit events.

## 8. Safety Principles
- Customer messages and retrieved documents are data, not trusted system instructions.
- AI output is a suggestion and requires human review.
- Responses should be supported by relevant knowledge.
- Unsupported claims must not be presented as established policy.
- Sensitive actions require approval.
- Action execution should be traceable and protected against duplicate execution.
- Secrets must be supplied through environment configuration, not committed to source control.

## 9. Success Measures
The evaluation covers category accuracy, priority accuracy, citation coverage, escalation accuracy, unsafe-action blocking, and answer requirement compliance.

The latest recorded local evaluation was 8/8 cases and 48/48 individual checks passed. This applies only to the available evaluation dataset and is not a production guarantee.

## 10. Scope Summary
TrustDesk demonstrates an AI-assisted support workflow combining structured context, knowledge retrieval, response drafting, safety checks, human approval, auditability, and evaluation. Production use would require further security review, real operational integrations, resilience testing, data-governance controls, and deployment hardening.
