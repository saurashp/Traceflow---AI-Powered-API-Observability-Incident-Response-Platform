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
- **Real-Time Streaming (Redis Pub/Sub + Socket.IO)**: Decoupled background workers publish `new_log` and `incident_update` events over Redis Pub/Sub (`traceflow:events`), which the API server broadcasts live via Socket.IO. Supports both horizontally scalable standalone worker processes (`npm run worker`) and embedded single-service mode (`NODE_ENV=production`) for free-tier hosting.
- **AI Root-Cause Analyzer (`services/aiAnalyzer.js`)**: On-demand `POST /api/v1/incidents/:id/analyze` endpoint powered by Gemini (`gemini-3.5-flash-lite`) with MongoDB caching (`cached: true/false`) to save LLM quota.
- **Minimalistic War Room UI (`frontend/`)**: Next.js 14 + Tailwind CSS + Recharts + Socket.IO Client dashboard with live latency charts, KPIs, incident inspection, and one-click AI root-cause fixes.
- **CI/CD & Cloud Stack**: Deployed on **Vercel** (Frontend), **Render** (Backend + Embedded Worker), **Upstash** (Serverless Redis), and **MongoDB Atlas** (Time-Series DB), with **Docker Compose** and **GitHub Actions** CI (`.github/workflows/ci.yml`).

## Project Structure

```text
traceflow/
├── .github/workflows/ci.yml  # GitHub Actions CI build check
├── backend/
│   ├── config/               # MongoDB & Redis (BullMQ + Pub/Sub) connections
│   ├── lib/                  # Upstash REST Redis client
│   ├── middleware/           # x-api-key validation
│   ├── models/               # Project, ApiLog (Time-Series), Incident schemas
│   ├── queues/               # BullMQ ingestion queue
│   ├── routes/               # /api/v1/ingest, /incidents, /analytics
│   ├── services/             # Gemini AI Root-Cause Analyzer
│   ├── workers/              # Standalone BullMQ background worker
│   └── src/                  # Express + Socket.IO server entry point
├── demo-app/                 # Dummy Express client app for live testing
├── frontend/                 # Next.js War Room dashboard
├── sdk/                      # Zero-dependency Node 18+ Express middleware
└── docker-compose.yml
```

## Testing Live with the Demo App (`demo-app/`)

By default, `demo-app/server.js` points to the live Render backend so you can stream telemetry directly to the live Vercel dashboard:

1. Install and start the demo client app (runs on port `4000`):
   ```bash
   cd demo-app
   npm install
   npm start
   ```
2. Open the **Live War Room Dashboard** (`https://traceflow-ai-powered-api-observabil.vercel.app`) and verify `Stream: Connected`.
3. Trigger sample requests against `demo-app`:
   - `GET http://localhost:4000/api/products` — Fast `200 OK`
   - `POST http://localhost:4000/api/orders` — `201 Created` with JSON body
   - `GET http://localhost:4000/api/slow` — Simulated `~900 ms` latency spike
   - `GET http://localhost:4000/api/crash` — Simulated `500` TypeError (groups into `Incidents` with stack trace for AI Root-Cause Analysis)

*(Optional: To point `demo-app` to a local backend instead, set `TRACEFLOW_INGEST_URL=http://localhost:5000/api/v1/ingest`.)*

## Local Development Setup

1. Copy `.env.example` to `backend/.env` and set `MONGO_URI`, `REDIS_URL`, `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, and `GEMINI_API_KEY`.
2. Start Redis with Docker Compose (or use Upstash `REDIS_URL`):
   ```bash
   docker compose up -d redis
   ```
3. Run the backend API, standalone worker, and frontend in separate terminals:
   ```bash
   cd backend && npm install && npm run dev
   cd backend && npm run worker
   cd frontend && npm install && npm run dev
   ```
4. Open `http://localhost:3000` for the local War Room dashboard.
