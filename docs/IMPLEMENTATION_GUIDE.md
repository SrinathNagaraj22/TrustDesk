# TrustDesk — Implementation Guide

## 1. Purpose
This guide describes how to configure, run, test, and extend the TrustDesk capstone.

## 2. Repository Layout
```text
TrustDesk/
├── backend/       Spring Boot application
├── frontend/      React/Vite application
├── data/          Sample data and knowledge base
├── docs/          Project documentation
├── infra/         Docker and monitoring configuration
├── scripts/       Optional capstone-pack Python utilities
├── README.md
└── TRUSTDESK_PROBLEM_STATEMENT.md
```

## 3. Prerequisites
- Java 17
- Node.js and npm
- Docker Desktop
- Git
- OpenRouter API key for live model access

The backend includes a Maven wrapper.

## 4. Environment Configuration
Backend settings include OpenRouter configuration, demo login credentials, CORS allowed origins, and database connection settings. The frontend uses `VITE_API_BASE_URL`.

Use `.env.example` files as references. Actual variable names and defaults must match `backend/src/main/resources/application.properties` and the deployment environment. Never commit real secrets.

## 5. Start Infrastructure
From the directory containing the applicable Compose file:
```bash
docker compose up -d
docker compose ps
```
For diagnostics:
```bash
docker compose logs --tail=100
```

## 6. Run Backend
Windows PowerShell:
```powershell
cd backend
.\mvnw.cmd clean test
.\mvnw.cmd spring-boot:run
```
Linux/macOS:
```bash
cd backend
./mvnw clean test
./mvnw spring-boot:run
```
The development backend is configured for port `8080`. Flyway applies configured migrations at startup.

## 7. Run Frontend
In a separate terminal:
```bash
cd frontend
npm install
npm run dev
```
Open the URL printed by Vite. Configure `VITE_API_BASE_URL` to point to the backend. The default Vite port is commonly `5173`, but use the actual configured port.

## 8. Main Workflows
- **Ticket review:** open the ticket workspace and inspect ticket/customer/order context.
- **Triage:** review category, priority, and escalation recommendation.
- **Knowledge:** search and inspect available support/policy documents.
- **Drafting:** generate a suggested response and review its references; streaming is available through the ticket draft stream endpoint.
- **Actions:** create a request, review its state, approve/reject as appropriate, and execute only when permitted.
- **Audit:** inspect trace records for AI and action workflow events.
- **Evaluation:** run the evaluation workflow and review aggregate and case-level results.

Action execution is an application workflow unless a real external connector is implemented and configured.

## 9. Optional Python Utilities
The `scripts/` directory contains optional utilities from the original capstone pack:
| Script | Purpose |
|---|---|
| `validate_pack.py` | Validates supplied capstone data |
| `seed_trustdesk.py` | Creates a local SQLite database from sample data |
| `run_baseline_retrieval.py` | Runs a simple keyword retrieval baseline |

These are not the primary backend and are not required to run the Spring Boot/PostgreSQL application. Run from the repository root when needed:
```bash
python scripts/validate_pack.py
python scripts/seed_trustdesk.py --db trustdesk_seed.db
python scripts/run_baseline_retrieval.py --db trustdesk_seed.db
```

## 10. Testing
Backend:
```powershell
cd backend
.\mvnw.cmd clean test
```
Frontend production build:
```bash
cd frontend
npm run build
```
Also smoke-test login, protected routes, ticket list/detail, customer/order context, triage, knowledge search, draft generation/streaming, action approval/rejection/execution, audit, evaluation, and health/metrics endpoints.

## 11. Monitoring
The configured monitoring path is Spring Boot Actuator -> Prometheus -> Grafana. Confirm Prometheus scrapes the backend metrics endpoint and Grafana uses the configured data source. Do not expose monitoring administration interfaces publicly without protection.

## 12. Troubleshooting
**Database connection failure:** verify container status, JDBC URL, credentials, database existence, and Compose logs.

**AI generation failure:** verify backend OpenRouter key, model identifier, provider availability, rate limits, and timeouts. Never place the key in frontend code.

**Frontend cannot reach backend:** verify backend availability, `VITE_API_BASE_URL`, CORS origin, and browser network errors.

**Migration failure:** inspect the Flyway error and migration order. Do not rewrite an already-applied shared migration; create a new versioned migration.

## 13. Deployment Checklist
- Use a managed or properly operated PostgreSQL database.
- Configure secrets in the hosting platform.
- Set the deployed frontend API base URL.
- Set backend CORS to the exact deployed frontend origin.
- Verify migrations on a clean deployment database.
- Check health endpoints.
- Run backend tests and frontend production build.
- Verify login, tickets, knowledge, drafts, actions, audit, and evaluation in the deployed environment.
- Protect metrics and dashboards.
- Document actual deployment URLs and limitations only after verification.
