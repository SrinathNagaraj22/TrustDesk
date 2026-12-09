# TrustDesk — API Contract

## 1. Purpose and Accuracy
This document records the known API surface and workflow conventions. The Spring controller classes and DTOs are the source of truth for exact paths, methods, request schemas, response schemas, and status codes. Do not infer routes from frontend labels.

## 2. Base URL
Local backend base URL: `http://localhost:8080`.

## 3. Conventions
- JSON is used for ordinary API request/response bodies.
- Frontend API base URL is configured through `VITE_API_BASE_URL`.
- Authentication follows the application's demo login flow.
- CORS origins are configured through `TRUSTDESK_CORS_ALLOWED_ORIGINS`.
- OpenRouter credentials remain on the backend.

## 4. Verified Endpoints
### Stream Ticket Draft
- **Method:** `POST`
- **Path:** `/api/tickets/{ticketId}/draft/stream`
- **Purpose:** stream suggested response content for a ticket.
- **Response:** incremental streaming response using SSE/streaming semantics.

Example:
```http
POST /api/tickets/TICKET_ID/draft/stream
Accept: text/event-stream
```
The exact request body, event framing, and error schema must be taken from the current controller implementation.

### List Action Requests
- **Method:** `GET`
- **Path:** `/api/actions`
- **Purpose:** retrieve action workflow records.
- **Known lifecycle states:** pending, approved, rejected, executed.
The exact response DTO and filtering parameters must be verified in the backend source.

## 5. Other API Areas
The application supports ticket listing/detail, knowledge-base listing/search, evaluation, and audit/trace views. Their exact paths and DTO schemas are intentionally not guessed here. Confirm them from the corresponding Spring `@RestController` classes and DTO definitions before documenting external integration usage.

## 6. Action Workflow
```text
Requested -> PENDING -> APPROVED -> EXECUTED
                                         -> REJECTED
```
Actual transitions depend on backend validation and action type.

Requirements:
- Validate action type and required payload fields on the server.
- Sensitive actions require approval.
- Rejected actions must not execute.
- Apply idempotency safeguards.
- Record significant state changes in the audit trail.

The exact request/approve/reject/execute endpoint paths must be copied from the action controller, not assumed.

## 7. Error Handling
Clients should handle validation failures, unauthenticated/unauthorised requests, missing records, invalid state transitions, AI provider errors/timeouts, database failures, and interrupted streams. Exact status codes and error response structure depend on the backend exception handlers.

## 8. Streaming Client Guidance
- Open the stream for the selected ticket.
- Append incoming content incrementally.
- Handle completion, errors, and network interruption.
- Do not treat partial output as an approved final response.
- Keep human review before the draft is used operationally.

## 9. Security
- Never expose OpenRouter keys in frontend code.
- Validate identifiers and action payloads on the backend.
- Do not trust client-side action status.
- Configure explicit CORS origins.
- Avoid returning secrets or unnecessary customer data.

## 10. Source of Truth
For a complete endpoint inventory, inspect controller classes, DTOs, service validation, security configuration, and exception handlers. Update this contract whenever a public route or DTO changes.
