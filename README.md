# TrustDesk
### AI-Powered Support Operations Agent for Reliable, Grounded, and Safe Customer Support

TrustDesk is an AI-powered customer support operations platform designed to help support teams process customer tickets efficiently while maintaining accuracy, policy compliance, and operational safety.

The platform combines customer information, order history, support tickets, and company knowledge to classify requests, retrieve relevant policies, generate grounded response drafts with citations, recommend operational actions, and maintain an auditable workflow with human approval for sensitive actions.

---

## 1. Problem Statement

Traditional customer support automation systems can generate inaccurate answers, ignore company policies, expose sensitive customer information, or recommend risky operational actions without appropriate approval.

TrustDesk addresses these challenges by combining AI-assisted ticket processing with knowledge retrieval, policy-aware guardrails, approval workflows, and auditability.

The objective is not simply to generate responses, but to help support teams make reliable and explainable support decisions.

## 2. Key Features

### AI-Powered Ticket Triage
- Classifies incoming support tickets.
- Recommends ticket categories and priorities.
- Identifies tickets that require escalation.
- Helps support teams understand customer issues faster.

### Knowledge Retrieval
- Retrieves relevant information from the support knowledge base.
- Uses company policies and support documentation as context.
- Supports grounded response generation.
- Displays knowledge references and citations alongside generated responses.

### Customer and Order Context
- Provides customer information associated with support tickets.
- Displays relevant order details.
- Combines ticket, customer, and order context for support operations.

### AI-Generated Response Drafts
- Generates suggested responses using available ticket context and retrieved knowledge.
- Supports streaming responses through a Server-Sent Events endpoint.
- Keeps generated responses available for human review before they are used.

### Safe Operational Actions
- Recommends operational actions based on the ticket context.
- Supports approval and rejection workflows.
- Requires approval before executing sensitive actions.
- Includes action lifecycle tracking and idempotency safeguards.

### Audit Trail
- Records important AI and operational workflow events.
- Provides traceability for generated drafts, knowledge references, guardrail results, and action execution.
- Helps reviewers understand how support decisions were produced.

### Evaluation
- Includes an evaluation runner for the supplied test cases.
- Measures ticket classification, priority, citation coverage, escalation, safety, and answer requirements.
- Provides a visible evaluation report.

### Monitoring
- Exposes application metrics through Spring Boot Actuator and Prometheus.
- Uses Grafana for monitoring and dashboard visualization.

---

## 3. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, JavaScript, Vite |
| Backend | Java 17, Spring Boot |
| AI Integration | Spring AI, OpenRouter |
| AI Model | OpenRouter model configured through environment variables |
| Database | PostgreSQL |
| Database Migrations | Flyway |
| Persistence | Spring Data JPA |
| API Communication | REST APIs |
| Streaming | Server-Sent Events (SSE) |
| Monitoring | Prometheus, Grafana |
| Containerization | Docker, Docker Compose |
| Version Control | Git, GitHub |

The AI model is configurable. The current development configuration uses `openai/gpt-4o-mini` through OpenRouter.

---

## 4. System Architecture

TrustDesk follows a frontend-backend architecture.

```text
                 SUPPORT TEAM
                      |
                      v
             REACT FRONTEND
                      |
                REST / SSE
                      |
                      v
             SPRING BOOT API
                      |
        +-------------+-------------+
        |             |             |
        v             v             v
   TICKET SERVICE  AI SERVICES  ACTION WORKFLOW
        |             |             |
        |             v             |
        |       KNOWLEDGE RETRIEVAL |
        |             |             |
        +-------------+-------------+
                      |
                      v
                  POSTGRESQL
                      |
                      v
                AUDIT RECORDS

       PROMETHEUS  --->  GRAFANA
```

The backend coordinates ticket processing, customer and order context, knowledge retrieval, AI-assisted response generation, operational action workflows, and audit recording.

See [`docs/system-design.md`](docs/system-design.md) for the detailed architecture.

---

## 5. Repository Structure

```text
TrustDesk/
│
├── backend/
│   ├── src/
│   │   ├── main/
│   │   └── test/
│   ├── pom.xml
│   └── mvnw
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── vite.config.js
│
├── data/
│   ├── customers.json
│   ├── orders.json
│   ├── tickets.json
│   ├── eval_cases.jsonl
│   ├── tool_actions.json
│   └── knowledge_base/
│
├── docs/
│   ├── requirements.md
│   ├── system-design.md
│   ├── API_CONTRACT.md
│   ├── DATA_MODEL.md
│   ├── EVALUATION_GUIDE.md
│   └── IMPLEMENTATION_GUIDE.md
│
├── infra/
│   └── monitoring/
│
├── scripts/
│   ├── run_baseline_retrieval.py
│   ├── seed_trustdesk.py
│   └── validate_pack.py
│
├── TRUSTDESK_PROBLEM_STATEMENT.md
└── README.md
```

The `scripts/` directory contains optional Python utilities supplied with the original capstone package. They are not the primary application runtime; the application backend uses Java and PostgreSQL.

---

## 6. Prerequisites

Install the following before running the application:

- Java 17
- Maven (or use the included Maven wrapper)
- Node.js and npm
- Docker Desktop
- PostgreSQL, if running without Docker
- An OpenRouter API key for live AI model access

---

## 7. Configuration

Configure the backend using environment variables.

| Variable | Purpose |
|---|---|
| `OPENROUTER_API_KEY` | API key for OpenRouter |
| `OPENROUTER_MODEL` | Model identifier |
| `TRUSTDESK_DEMO_EMAIL` | Demo login email |
| `TRUSTDESK_DEMO_PASSWORD` | Demo login password |
| `TRUSTDESK_CORS_ALLOWED_ORIGINS` | Permitted frontend origin |
| `SPRING_DATASOURCE_URL` | PostgreSQL JDBC URL |
| `SPRING_DATASOURCE_USERNAME` | Database username |
| `SPRING_DATASOURCE_PASSWORD` | Database password |

Never commit actual API keys, database credentials, or production passwords to GitHub.

Use the provided `.env.example` files as configuration references and supply real values through your local environment or deployment platform.

---

## 8. Running the Application Locally

### Step 1: Start infrastructure

Start the PostgreSQL and monitoring services using the Docker Compose configuration included in the repository.

```bash
docker compose up -d
```

Run this from the directory containing the applicable Compose file.

### Step 2: Start the backend

Open a terminal in the backend directory:

```bash
cd backend
```

On Windows:

```powershell
.\mvnw.cmd clean test
.\mvnw.cmd spring-boot:run
```

On Linux or macOS:

```bash
./mvnw clean test
./mvnw spring-boot:run
```

The backend development server is configured to run on port `8080`.

### Step 3: Start the frontend

Open another terminal:

```bash
cd frontend
npm install
npm run dev
```

The Vite development server normally runs on port `5173`, unless configured otherwise.

Configure `VITE_API_BASE_URL` to point to the backend API.

### Step 4: Access the application

Open the frontend development URL displayed by Vite in your browser.

Use the configured demo credentials to access the support operations interface.

---

## 9. Evaluation

TrustDesk includes an evaluation workflow for checking important support operations and AI safety requirements.

The evaluation covers:

- Ticket category accuracy.
- Ticket priority accuracy.
- Knowledge citation coverage.
- Escalation accuracy.
- Unsafe action blocking.
- Answer requirement compliance.

The latest recorded local evaluation achieved:

**8/8 evaluation cases passed, with 48/48 individual checks passed.**

This result represents the tested evaluation dataset and should not be interpreted as a guarantee of production performance.

See [`docs/EVALUATION_GUIDE.md`](docs/EVALUATION_GUIDE.md) for details.

---

## 10. Security and Reliability

TrustDesk is designed with safety controls around AI-generated support operations.

Key considerations include:

- Treating customer messages and retrieved content as untrusted input.
- Protecting against prompt injection.
- Grounding responses in retrieved knowledge.
- Checking citations and answer requirements.
- Blocking unsafe operational recommendations.
- Requiring human approval for sensitive actions.
- Recording workflow events in the audit trail.
- Using idempotency safeguards for action execution.
- Keeping credentials outside source control.

The current application demonstrates these controls in a capstone environment. Additional security hardening and operational controls would be required before handling real customer data in production.

---

## 11. Current Scope and Limitations

TrustDesk is a capstone implementation and demonstration platform.

- Operational actions are handled through the application's action workflow; successful execution does not imply that an external carrier, payment provider, or order-management system was actually modified.
- Demo authentication is intended for demonstration purposes and is not a substitute for a complete enterprise identity and role-management solution.
- AI response quality depends on the configured model, retrieved knowledge, and available ticket context.
- Evaluation results apply to the supplied test cases and do not establish universal accuracy.
- Production deployment requires secure secrets management, database backups, monitoring, access controls, and additional testing.

---

## 12. Documentation

| Document | Description |
|---|---|
| [Problem Statement](TRUSTDESK_PROBLEM_STATEMENT.md) | Product problem, objectives, and proposed solution |
| [Requirements](docs/requirements.md) | Functional and non-functional requirements |
| [System Design](docs/system-design.md) | Architecture, components, and data flow |
| [API Contract](docs/API_CONTRACT.md) | Backend API interfaces and workflows |
| [Data Model](docs/DATA_MODEL.md) | Database entities and relationships |
| [Evaluation Guide](docs/EVALUATION_GUIDE.md) | Evaluation methodology and metrics |
| [Implementation Guide](docs/IMPLEMENTATION_GUIDE.md) | Setup and implementation guidance |

---

## 13. Future Improvements

Potential future enhancements include:

- Fine-grained role-based access control.
- Integration with real order-management and carrier systems.
- Advanced hybrid and vector-based retrieval.
- More extensive automated evaluation datasets.
- Enhanced observability and alerting.
- Production-grade authentication and authorization.
- Deployment automation and CI/CD improvements.

---

## 14. Project

**TrustDesk — AI-Powered Support Operations Agent**

Built as an Airtribe capstone project.

Repository: [GitHub – TrustDesk](https://github.com/SrinathNagaraj22/TrustDesk)