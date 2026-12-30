<div align="center">

# VeraLearn

**AI-Powered Active Recall Study Platform with SM-2 Spaced Repetition & Grounded Conversational Tutoring**

[![CI](https://github.com/uthmanqamarudeen/VeraLearn/actions/workflows/ci.yml/badge.svg)](https://github.com/uthmanqamarudeen/VeraLearn/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111+-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%26%20RLS-3ECF8E?logo=supabase)](https://supabase.com/)
[![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)](https://www.python.org/)

[Overview](#overview) • [Architecture](#architecture) • [Features](#features) • [Security Model](#security-model) • [Database Schema](#database-schema) • [Getting Started](#getting-started) • [Roadmap](#roadmap)

</div>

---

## Overview

VeraLearn transforms uploaded PDF lecture slides and textbooks into structured active-recall study sets powered by a provider-agnostic LLM engine and the SuperMemo SM-2 spaced repetition algorithm.

**Problems it solves:**
- **Passive review fatigue:** Converts static PDFs into atomic flashcards, plausible-distractor MCQs, cloze deletions, written synthesis prompts, structured notes, and analogy-driven tutor lessons.
- **Opaque scheduling:** Maps every practice item across four concrete mastery states (`Unfamiliar` -> `Learning` -> `Familiar` -> `Mastered`) using SM-2 ease factors and review intervals.
- **Vendor lock-in & high cost:** Abstracts Google Gemini (default `gemini-2.5-flash`), DeepSeek, OpenAI, and Groq behind a single router interface.
- **Offline exploration:** Ships with an interactive 13-item Demo Mode (`samples/sample_study_set.json`) so reviewers can test every active recall flow immediately without configuring API keys.

---

## Architecture

```mermaid
flowchart TB
  subgraph Client["Frontend — Next.js 14 App Router (Untrusted Client)"]
    UI["Study Views: Flashcards, Quiz, Cloze, Written, Notes, Lesson"]
    AuthUI["Supabase Auth Modal & Demo Mode"]
    SSE["Line-Buffered JSON SSE Client"]
  end

  subgraph API["Backend — FastAPI Trust Boundary"]
    MW["CORS Allowlist + Security Headers + Rate Limiter"]
    JWT["JWT Verification & Ownership Guard"]
    Parser["PyMuPDF Parser (Magic Bytes, Size & Page Limits)"]
    SM2["SM-2 Spaced Repetition Engine"]
    Router["Provider-Agnostic LLM Router"]
  end

  subgraph Data["Persistence & External Services"]
    DB["Supabase PostgreSQL (12 Tables + RLS Policies)"]
    LLM["Gemini / DeepSeek / OpenAI / Groq"]
  end

  UI --> AuthUI
  UI --> SSE
  UI -->|Bearer JWT| MW
  SSE -->|Bearer JWT| MW
  MW --> JWT
  JWT --> Parser
  JWT --> SM2
  JWT --> Router
  JWT --> DB
  Router --> LLM
  SM2 --> DB
```

---

## Features

| Module | Status | Implementation Highlights |
| --- | --- | --- |
| **3D Active Recall Flashcards** | Implemented | Interactive flip animations with 4-button SM-2 ratings (`Again`, `Hard`, `Good`, `Easy`) and pagination. |
| **Multiple-Choice Quiz (MCQs)** | Implemented | 4-option questions with instant feedback, color-coded states, and pedagogical explanations. |
| **Fill-in-the-Blank (Cloze)** | Implemented | Case-insensitive keyword matching, optional contextual hints, and full resolved sentences. |
| **Written Test & Rubric Grading** | Implemented | AI grading via `/api/v1/tutor/evaluate-written` when signed in; transparent deterministic offline rubric self-check in Demo Mode. |
| **Structured Study Notes** | Implemented | Hierarchical topic sections with bulleted summaries, key terminology, and safe `ReactMarkdown` rendering. |
| **Masterclass Tutor Lesson** | Implemented | Real-world analogies, `Think About It` reflective prompts, and integrated review summaries. |
| **Grounded AI Tutor Chat** | Implemented | Streaming Server-Sent Events (SSE) JSON frames grounded in uploaded study set documents/notes. |
| **PDF Ingestion & Generation** | Implemented | Validates `%PDF-` magic header, enforces 20 MB / 300-page caps, sanitizes filenames, and stores extracted text per owner. |
| **In-Set Search** | Implemented | Bottom-nav search filtering across flashcards, quizzes, blanks, written prompts, and notes with one-click tab navigation. |
| **Audio Overview Podcast** | Planned | Clearly labeled `Coming Soon` in both the Method Tabs and Upload Modal. |
| **Snap & Solve (Camera OCR)** | Planned | Clearly labeled `Coming Soon` in the Bottom Navigation bar. |

---

## Security Model

The Next.js client is treated as **untrusted**; all identity, authorization, validation, and scheduling happen in the FastAPI backend and Supabase PostgreSQL RLS layer.

### Endpoint Access Policy Matrix

Every FastAPI route is registered in `ENDPOINT_ACCESS_POLICY` (`backend/app/core/security.py`) and enforced by both runtime tests and `npm run security:check`:

| Method | Path | Policy | Enforcement |
| --- | --- | --- | --- |
| `GET` | `/health` | `PUBLIC` | Minimal status payload only (no env or key leakage) |
| `POST` | `/api/v1/generate/upload` | `AUTH` | Bearer JWT + `rate_limit(10/min)` + PDF/filename validation |
| `POST` | `/api/v1/generate/on-demand` | `AUTH` | Bearer JWT + `rate_limit(10/min)` + ownership check |
| `POST` | `/api/v1/mastery/attempt` | `AUTH` | Bearer JWT + `rate_limit(60/min)` + ownership check + server-side SM-2 |
| `GET` | `/api/v1/mastery/summary/{study_set_id}` | `AUTH` | Bearer JWT + `rate_limit(60/min)` + ownership check (fail-closed `503` if DB unset) |
| `POST` | `/api/v1/tutor/chat/stream` | `AUTH` | Bearer JWT + `rate_limit(30/min)` + ownership check + JSON SSE error sanitization |
| `POST` | `/api/v1/tutor/evaluate-written` | `AUTH` | Bearer JWT + `rate_limit(30/min)` + bounded input lengths |

### Additional Hardening

- **IDOR Prevention:** User identity is always extracted from verified JWTs (`SUPABASE_JWT_SECRET` HS256 or Supabase Auth `get_user`). Study set lookups filter by both `id` and `user_id`, returning `404` for unauthorized access.
- **Database RLS:** All 12 tables enable Row-Level Security with explicit `USING` and `WITH CHECK` policies; `profiles` updates block self-upgrading `tier`; `handle_new_user()` sets `search_path = public`.
- **HTTP & Browser Headers:** Strict Content-Security-Policy (no `unsafe-eval` in production), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Cache-Control: no-store` on `/api/*`.
- **Upload Safety:** 20 MB cap, 300-page cap, `%PDF-` signature validation, empty/corrupt rejection, and path-traversal filename sanitization.
- **Automated Security Gate:** `scripts/security-check.mjs` blocks missing route policies, unguarded protected endpoints, secrets, personal paths, unsafe DOM/shell calls, missing RLS policies, and tracked `.env` files.

---

## Database Schema

Defined in [`supabase/migrations/001_initial_schema.sql`](supabase/migrations/001_initial_schema.sql):

- **Identity & Ownership:** `profiles`, `study_sets`, `source_documents`
- **Generated Artifacts:** `notes` (unique `study_set_id`), `flashcards`, `quiz_questions`, `fill_in_blanks`, `written_questions` (with `rubric_keywords`), `tutor_lessons` (unique `study_set_id`)
- **Conversational Tutor:** `tutor_conversations`, `tutor_messages`
- **Adaptive Scheduling:** `item_mastery` (unique `(user_id, item_type, item_id)` storing `status`, `repetitions`, `ease_factor`, `interval_days`, `next_review_at`)

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | Next.js 14 (App Router), React 18, TypeScript, Tailwind CSS, Lucide Icons, `react-markdown`, `@supabase/supabase-js` |
| **Backend** | Python 3.11+, FastAPI, Pydantic v2, PyJWT, PyMuPDF (`pymupdf`), Uvicorn |
| **AI Providers** | Google Gemini (`google-generativeai`), OpenAI-compatible clients (`openai` for DeepSeek, Groq, OpenAI) |
| **Data & Auth** | Supabase (PostgreSQL, Row-Level Security, Supabase Auth) |
| **Quality & CI** | ESLint, Prettier, `tsc`, Pylint, Pytest, Node `--test`, custom security gate, GitHub Actions |

---

## Project Structure

```text
VeraLearn/
├── .github/workflows/ci.yml        # Automated CI running `npm run verify`
├── .githooks/pre-push              # Local pre-push hook running `npm run verify`
├── backend/
│   ├── app/
│   │   ├── api/v1/                 # generate.py, mastery.py, tutor_chat.py
│   │   ├── core/                   # security.py, spaced_repetition.py, supabase_client.py
│   │   ├── schemas/                # Pydantic v2 request/response models
│   │   ├── services/               # document_parser.py & llm/ router/providers
│   │   └── main.py                 # FastAPI entry point, CORS, security headers
│   ├── tests/                      # Deterministic offline unit, parser & security tests
│   ├── pyproject.toml
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── app/                    # layout.tsx, globals.css, page.tsx
│   │   ├── components/             # Auth/, Modals/, Navigation/, StudySet/
│   │   ├── lib/                    # api.ts, mastery.ts, supabase.ts
│   │   └── types/                  # Shared TypeScript interfaces
│   ├── tests/                      # Node built-in unit tests for frontend utilities
│   ├── .env.example
│   ├── next.config.mjs             # CSP & security headers
│   └── package.json
├── samples/                        # Original sample study set JSON & lecture excerpt
├── scripts/
│   ├── run-backend-checks.mjs      # Cross-platform Python lint & pytest runner
│   └── security-check.mjs          # Automated pre-push security gate
├── supabase/migrations/            # Initial PostgreSQL schema & RLS policies
├── .env.example
├── LICENSE
└── package.json                    # Root orchestration scripts (`npm run verify`)
```

---

## Getting Started

### Prerequisites

- **Node.js** 20+ (22 recommended) & npm
- **Python** 3.11+ (3.13 recommended)
- Optional: a [Supabase](https://supabase.com/) project and an LLM API key (e.g., [Google AI Studio](https://aistudio.google.com/)) for live upload, generation, grading, and streaming tutor features.

### 1. Configure Environment Variables

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env.local
```

| Variable | Scope | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Backend | API key for primary Gemini provider |
| `GEMINI_MODEL` | Backend | Default: `gemini-2.5-flash` |
| `ACTIVE_LLM_PROVIDER` | Backend | `gemini` \| `deepseek` \| `openai` \| `groq` |
| `DEEPSEEK_API_KEY` / `OPENAI_API_KEY` / `GROQ_API_KEY` | Backend | Optional fallback providers |
| `NEXT_PUBLIC_SUPABASE_URL` | Both | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Both | Supabase public anonymous key |
| `SUPABASE_SERVICE_ROLE_KEY` | Backend | Service role key (never expose to frontend) |
| `SUPABASE_JWT_SECRET` | Backend | Local HS256 JWT verification secret |
| `NEXT_PUBLIC_API_URL` | Frontend | Backend base URL (default: `http://localhost:8000`) |
| `CORS_ORIGINS` | Backend | Comma-separated allowed browser origins |

Apply `supabase/migrations/001_initial_schema.sql` in your Supabase SQL Editor before enabling live database persistence.

### 2. Install & Run Locally

**Backend:**
```bash
cd backend
python -m venv venv
# Windows: .\venv\Scripts\activate | macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000). Without `.env` credentials, the app runs smoothly in offline **Demo Mode**.

---

## Testing & Verification

From the repository root, run the full quality & security pipeline:

```bash
npm run verify
```

Individual commands:

```bash
npm run lint            # ESLint + TypeScript + Python compileall/pylint
npm run security:check  # Route policy parity, secret/pattern scan, RLS & .env checks
npm run test            # Pytest backend suite + Node frontend utility tests
npm run build           # Next.js production build
```

Enable the local pre-push hook (automatically runs `npm run verify` before pushing):

```bash
npm run prepare
```

---

## Sample Data

- Original sample dataset: [`samples/sample_study_set.json`](samples/sample_study_set.json)
- Original lecture text excerpt: [`samples/sample_lecture_excerpt.txt`](samples/sample_lecture_excerpt.txt)

---

## Roadmap

- [ ] **Audio Overview Podcast:** Multi-speaker conversational audio summaries generated from notes.
- [ ] **Snap & Solve (Camera OCR):** Photo-to-solution workflow for handwritten or printed problems.
- [ ] **Multi-Set Library UI:** Full Supabase-backed dashboard listing, renaming, and deleting multiple user study sets.
- [ ] **Distributed Rate Limiting:** Redis-backed rate limiter for horizontally scaled backend deployments.
- [ ] **OCR for Scanned PDFs:** Fallback text extraction for image-only lecture slides.

---

## License & Author

Released under the [MIT License](LICENSE) © 2026 **Uthman Qamarudeen**.
