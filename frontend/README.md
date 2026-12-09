# TrustDesk Frontend

TrustDesk is an enterprise AI-powered customer support operations platform built with React, JavaScript, Vite, Tailwind CSS, shadcn/ui primitives, React Router, Axios, TanStack Query, Lucide React, and Recharts.

It helps support teams handle customer requests with:
1. **AI-powered support operations** (classification, triage, and draft generation).
2. **Policy-grounded decisions** (searchable knowledge base and verifiable response citations).
3. **Human control over sensitive actions** (separate approval, rejection, and execution workflows).

## Prerequisites

- Node.js 18+
- npm 9+
- TrustDesk Backend API running (defaults to `http://localhost:8080`)

## Environment Configuration

Copy `.env.example` to `.env` and configure the backend API base URL:

```bash
cp .env.example .env
```

```env
VITE_API_BASE_URL="http://localhost:8080"
```

You can also inspect or override the active API Base URL at runtime on the **Settings** page (`/settings`). No LLM or OpenRouter credentials are stored or exposed in the frontend.

## Local Development

```bash
npm install
npm run dev
```

The development server runs on `http://localhost:3000`.

## Production Build & Deployment

```bash
npm run build
```

Static production assets are output to `dist/` and can be deployed independently to any static hosting provider, CDN, or reverse proxy (Nginx, Cloud Run, Vercel, Netlify) with SPA fallback routing to `index.html`.

## Backend API Integration

Live endpoints integrated via Axios (`src/api/`):

- `GET /api/tickets`
- `GET /api/tickets/{ticketId}`
- `GET /api/knowledge/search?q={query}`
- `POST /api/tickets/{ticketId}/triage`
- `POST /api/tickets/{ticketId}/draft`
- `POST /api/tickets/{ticketId}/actions`
- `GET /api/tickets/{ticketId}/actions`
- `POST /api/actions/{actionId}/approve`
- `POST /api/actions/{actionId}/reject`
- `POST /api/actions/{actionId}/execute`

Endpoints pending backend implementation (`GET /api/traces`, `GET /api/evaluations`, `POST /api/evaluations/run`, `GET /api/actions`) are isolated in `src/api/observabilityApi.js` and `src/api/actionApi.js` and clearly marked in the UI without fabricating mock data.
