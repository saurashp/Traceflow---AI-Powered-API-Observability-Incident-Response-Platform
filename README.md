# TraceFlow — AI-Powered API Observability & Incident Response Platform

- **Live War Room Dashboard (Vercel):** https://traceflow-ai-powered-api-observabil.vercel.app
- **Live Backend API (Render):** https://traceflow-ai-powered-api-observability.onrender.com

> **VERIFIED BENCHMARKS & TEST RESULTS (50 CONCURRENT CONNECTIONS, 10.18s LOAD TEST):**
> - **1,100 / 1,100 REQUESTS HANDLED WITH 0% FAILURE RATE (100% `202 ACCEPTED`)**
> - **108 REQ/SEC AVERAGE THROUGHPUT | 456.33 MS AVG LATENCY | 1,153.81 MS P99 LATENCY**
> - **ZERO DROPPED JOBS — BACKGROUND WORKER DRAINED QUEUED LOGS INTO MONGODB ATLAS TIME-SERIES WITH `0` FAILURES**
> - **8/8 END-TO-END CHECKS PASSING (SDK, API KEY AUTH, BULLMQ, REDIS PUB/SUB + SOCKET.IO, GEMINI AI ANALYZER WITH DB CACHING, NEXT.JS DASHBOARD)**

TraceFlow is a lightweight, real-time API observability and incident response platform (a mini Datadog/Sentry + AI Debugger) built for Node.js/Express backends.

## Core Architecture

- **Zero-Dependency SDK (`sdk/`)**: Node 18+ Express middleware (`traceflowMiddleware` + `traceflowErrorHandler`) that captures request latency (`hrtime`), status codes, payloads, and error stack traces asynchronously without blocking client responses.
- **Async Ingestion Queue (`backend/`)**: `POST /api/v1/ingest` endpoint protected by `x-api-key` validation, backed by Redis + BullMQ workers that persist telemetry into MongoDB Time-Series collections (7-day automatic TTL) and group `5xx` errors into incidents by `errorHash`.
- **Real-Time Streaming (Redis Pub/Sub + Socket.IO)**: Decoupled background workers publish `new_log` and `incident_update` events over Redis Pub/Sub (`traceflow:events`), which the API server broadcasts live via Socket.IO. Supports both horizontally scalable standalone worker processes and embedded single-service mode (`NODE_ENV=production`) for free-tier hosting.
- **AI Root-Cause Analyzer (`services/aiAnalyzer.js`)**: On-demand `POST /api/v1/incidents/:id/analyze` endpoint powered by Gemini (`gemini-3.5-flash-lite`) with MongoDB caching (`cached: true/false`) to save LLM quota.
- **Minimalistic War Room UI (`frontend/`)**: Next.js 14 + Tailwind CSS + Recharts + Socket.IO Client dashboard with live latency charts, KPIs, incident inspection, and one-click AI root-cause fixes.
- **CI/CD & Containers**: Docker Compose (`mongodb`, `redis`, `backend`, `frontend`) + GitHub Actions build verification (`.github/workflows/ci.yml`).

## Tech Stack

- **Frontend**: Next.js 14, React 18, Tailwind CSS, Recharts, Socket.IO Client
- **Backend & Queue**: Node.js, Express, Redis, BullMQ, ioredis, Socket.IO
- **Database**: MongoDB Atlas (Time-Series collections + compound-indexed Incidents)
- **AI & DevOps**: Google Gemini API (`@google/genai`), Docker, Docker Compose, GitHub Actions

## Project Structure

```text
traceflow/
├── .github/workflows/ci.yml  # GitHub Actions CI build check
├── backend/
│   ├── config/               # MongoDB & Redis (BullMQ + Pub/Sub) connections
│   ├── middleware/           # x-api-key validation
│   ├── models/               # Project, ApiLog (Time-Series), Incident schemas
│   ├── queues/               # BullMQ ingestion queue
│   ├── routes/               # /api/v1/ingest, /incidents, /analytics
│   ├── services/             # Gemini AI Root-Cause Analyzer
│   ├── workers/              # Standalone BullMQ background worker
│   └── src/                  # Express + Socket.IO server entry point
├── demo-app/                 # Dummy Express client app for end-to-end testing
├── frontend/                 # Next.js War Room dashboard
├── sdk/                      # Zero-dependency Node 18+ Express middleware
└── docker-compose.yml
```

## Quick Start

1. Copy `.env.example` to `backend/.env` and set `MONGO_URI`, `REDIS_URL`, and `GEMINI_API_KEY`.
2. Start Redis with Docker Compose:
   ```bash
   docker compose up -d redis
   ```
3. Start the backend API, background worker, frontend, and demo app:
   ```bash
   cd backend && npm run dev
   cd backend && npm run worker
   cd frontend && npm run dev
   cd demo-app && npm start
   ```
4. Open `http://localhost:3000` for the live War Room dashboard.
