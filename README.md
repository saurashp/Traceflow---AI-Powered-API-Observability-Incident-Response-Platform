# TraceFlow — AI-Powered API Observability & Incident Response Platform

TraceFlow is a lightweight, real-time API observability and incident response platform (a mini Datadog/Sentry + AI Debugger) built for Node.js/Express backends.

## Core Architecture

- **Lightweight SDK / Middleware (`sdk/`)**: Express middleware that captures request latency, status codes, and error stack traces with minimal overhead.
- **Async Ingestion Queue (`backend/`)**: High-throughput log ingestion backed by Redis + BullMQ workers, persisting telemetry into MongoDB Time-Series collections (with 7-day automatic TTL) and grouping `5xx` errors into incidents.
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
├── backend/          # Express API, BullMQ workers, Mongoose models, AI analyzer
│   ├── config/       # MongoDB connection
│   ├── models/       # Project, ApiLog (Time-Series), Incident schemas
│   └── src/          # Server entry point
├── frontend/         # Next.js War Room dashboard
├── sdk/              # Lightweight Express middleware
└── docker-compose.yml
```

## Quick Start

1. Copy `.env.example` to `backend/.env` and fill in your `MONGO_URI`, `REDIS_URL`, and API keys.
2. Start services with Docker Compose:
   ```bash
   docker-compose up --build
   ```
3. Or run locally:
   ```bash
   cd backend && npm install && npm run dev
   cd frontend && npm install && npm run dev
   ```
