"""
VeraLearn Backend Service
FastAPI Application Entry Point
"""

import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

from .api.v1.generate import router as generate_router
from .api.v1.mastery import router as mastery_router
from .api.v1.tutor_chat import router as tutor_router

app = FastAPI(
    title="VeraLearn - Adaptive Learning Engine",
    description="Backend service powering active recall, spaced repetition, and on-demand study generation.",
    version="1.0.0",
)

# CORS Configuration
origins = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(generate_router, prefix="/api/v1")
app.include_router(mastery_router, prefix="/api/v1")
app.include_router(tutor_router, prefix="/api/v1")


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "active_llm": os.getenv("ACTIVE_LLM_PROVIDER", "gemini"),
        "supabase_connected": bool(os.getenv("NEXT_PUBLIC_SUPABASE_URL")),
    }


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("BACKEND_PORT", 8000))
    host = os.getenv("BACKEND_HOST", "0.0.0.0")
    uvicorn.run("app.main:app", host=host, port=port, reload=True)
