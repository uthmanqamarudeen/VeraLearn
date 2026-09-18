<div align="center">

# 🎓 VeraLearn

**AI-Powered Active Recall Study Platform with Spaced Repetition & Conversational Tutoring**

*Democratizing high-yield, adaptive education for students everywhere.*

---

[![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)](https://nextjs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?logo=fastapi)](https://fastapi.tiangolo.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%26%20Auth-3ECF8E?logo=supabase)](https://supabase.com/)
[![Gemini](https://img.shields.io/badge/Google%20Gemini-1.5%20Flash-4285F4?logo=google)](https://aistudio.google.com/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind-CSS-38B2D8?logo=tailwind-css)](https://tailwindcss.com/)

</div>

---

## 💡 The Problem & The Mission

Top-tier adaptive study platforms often charge exorbitant subscription fees (upwards of **₦200,000 / ~$130 per month**), completely pricing out typical students in emerging markets and universities.

**VeraLearn** breaks this barrier by reverse-engineering frontier learning systems into an open, cost-effective, curriculum-grade engine. By leveraging Google Gemini 1.5 Flash's 1M-token context and native document ingestion, VeraLearn generates comprehensive, 500+ item study sets from raw lecture slides for **under ₦50 NGN ($0.03 USD)** per set—a **99.9% cost reduction** without sacrificing academic depth.

---

## ✨ Features & Learning Modalities

VeraLearn takes any uploaded course material (lecture slides, textbook chapters, PDFs) and transforms it on-demand into an active learning ecosystem:

- **📚 Structured Study Notes**: Hierarchical concept breakdown with key technical terminology, definitions, and bulleted summaries.
- **🃏 3D Active Recall Flashcards**: Atomic front/back question pairs with realistic 3D flip animations and Spaced Repetition evaluation.
- **📝 Multiple Choice Quizzes (MCQs)**: University-caliber 4-option questions featuring **plausible distractors** and instant pedagogical explanations.
- **✍️ Fill-in-the-Blank (Cloze Deletion)**: Targeted recall testing critical operative keywords (`__________`) with interactive hints.
- **📋 Written & Short-Answer Tests**: Analytical questions evaluated against authoritative model answers with AI scoring and diagnostic feedback.
- **🧠 Masterclass Tutor Lessons**: Conceptual lessons utilizing real-world analogies, comparison tables, and embedded *"Think About It"* reflective check-ins.
- **💬 Grounded AI Personal Tutor**: Real-time conversational tutor chat with Server-Sent Events (SSE) streaming, strictly grounded in the uploaded course material.
- **📈 4-Tier Spaced Repetition Engine (SuperMemo SM-2)**: Dynamically maps every card and question across:
  $$\text{Unfamiliar} \longrightarrow \text{Learning} \longrightarrow \text{Familiar} \longrightarrow \text{Mastered}$$

---

## 🏗️ Architecture & Tech Stack

```
┌────────────────────────────────────────────────────────────────────────┐
│                         VERALEARN ARCHITECTURE                         │
├───────────────────────────────────┬────────────────────────────────────┤
│           FRONTEND                │              BACKEND               │
│  - Next.js 14 App Router          │  - Python FastAPI Service          │
│  - Tailwind CSS (Dark Mode)       │  - Universal PyMuPDF Parser        │
│  - Framer Motion 3D Flips         │  - Provider-Agnostic LLM Router    │
│  - Mobile-First Responsive UI     │  - Mathematical SM-2 Engine        │
├───────────────────────────────────┴────────────────────────────────────┤
│                       SUPABASE POSTGRESQL & AUTH                       │
│  - Multi-tenant Row-Level Security│  - Real-Time Item Mastery State    │
│  - Storage Buckets for Documents  │  - Relational Schema Migrations    │
└────────────────────────────────────────────────────────────────────────┘
```

- **Frontend**: Next.js 14, React 18, Tailwind CSS, Lucide Icons, Framer Motion.
- **Backend**: Python 3.13, FastAPI, PyMuPDF, Pydantic v2.
- **AI Engine**: Provider-agnostic adapter supporting **Google Gemini 1.5 Flash** (Primary), **DeepSeek (V3/R1)**, **Groq (Llama 3.3)**, and **OpenAI (GPT-4o-mini)**.
- **Database & Auth**: Supabase (PostgreSQL with RLS policies, Storage buckets, Auth triggers).

---

## 🚀 Getting Started

### 1. Clone & Configure Environment
```bash
cp .env.example .env
```
Add your API keys in `.env`:
- `GEMINI_API_KEY`: Get a free key at [Google AI Studio](https://aistudio.google.com/).
- `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_ANON_KEY`: From your [Supabase Dashboard](https://supabase.com/).

### 2. Backend Setup
```bash
cd backend
python -m venv venv
.\venv\Scripts\activate      # Windows (or source venv/bin/activate on Mac/Linux)
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
Run SM-2 Spaced Repetition tests:
```bash
python tests/run_tests.py
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🗄️ Database Setup (Supabase)

Run the SQL migration in `supabase/migrations/001_initial_schema.sql` directly inside your Supabase SQL Editor to provision all tables, enums, triggers, and Row-Level Security policies.

---

## 📄 License

MIT License. Designed with ❤️ for students.
