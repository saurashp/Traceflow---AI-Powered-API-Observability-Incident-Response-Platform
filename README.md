# TraceFlow — AI-Powered API Observability & Incident Response Platform

TraceFlow is a lightweight, real-time API observability and incident response platform (a mini Datadog/Sentry + AI Debugger) built for Node.js/Express backends.

## Core Architecture

- **Lightweight SDK / Middleware (`sdk/`)**: Express middleware that captures request latency, status codes, and error stack traces with minimal overhead.
- **Async Ingestion Queue (`backend/`)**: High-throughput `POST /api/v1/ingest` endpoint protected by `x-api-key` validation, backed by Redis + BullMQ workers that persist telemetry into MongoDB Time-Series collections (7-day automatic TTL) and group `5xx` errors into incidents by `errorHash`.
- **Real-Time War Room (`frontend/`)**: Next.js + Tailwind CSS + Recharts + Socket.IO live dashboard for latency graphs, error rates, and incident inspection.
- **AI Root-Cause Analyzer**: Automatically analyzes new error spikes via LLM APIs to surface plain-English explanations and suggested code fixes.
- **Smart Alerting & DevOps**: Discord/Slack webhook alerts on threshold breaches, containerized with Docker Compose.

## Tech Stack

- **Frontend**: Next.js, React, Tailwind CSS, Recharts, Socket.IO Client
- **Backend & Queue**: Node.js, Express, Redis, BullMQ, Socket.IO
- **Database**: MongoDB Atlas (Time-Series collections + compound-indexed Incidents)
- **DevOps**: Docker, Docker Compose

## Project Structure

```text
traceflow/
├── backend/
│   ├── config/       # MongoDB & Redis connections
│   ├── middleware/   # x-api-key validation
│   ├── models/       # Project, ApiLog (Time-Series), Incident schemas
│   ├── queues/       # BullMQ ingestion queue
│   ├── routes/       # /api/v1/ingest endpoint
│   ├── workers/      # Standalone BullMQ background worker
│   └── src/          # Express server entry point
├── frontend/         # Next.js War Room dashboard
├── sdk/              # Lightweight Express middleware
└── docker-compose.yml
```

## Quick Start

1. Copy `.env.example` to `backend/.env` and fill in your `MONGO_URI`, `REDIS_URL`, and API keys.
2. Start Redis (or the full stack) with Docker Compose:
   ```bash
   docker compose up -d redis
   ```
3. Run the backend API server and standalone BullMQ worker in separate terminals:
   ```bash
   cd backend && npm run dev
   cd backend && npm run worker
   ```
4. Test log ingestion:
   ```bash
   curl -X POST http://localhost:5000/api/v1/ingest \
     -H "x-api-key: tf_test123" \
     -H "Content-Type: application/json" \
     -d '{"method":"GET","endpoint":"/api/products","statusCode":200,"latencyMs":42}'
   ```
