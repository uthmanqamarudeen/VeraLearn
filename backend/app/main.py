"""
VeraLearn Backend Service
FastAPI Application Entry Point
"""

import os
from fastapi import FastAPI, Request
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
raw_origins = os.getenv("CORS_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
origins = [origin.strip() for origin in raw_origins.split(",") if origin.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    if request.url.path.startswith("/api/"):
        response.headers["Cache-Control"] = "no-store"
    return response


# Include Routers
app.include_router(generate_router, prefix="/api/v1")
app.include_router(mastery_router, prefix="/api/v1")
app.include_router(tutor_router, prefix="/api/v1")


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "version": "1.0.0",
    }


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("BACKEND_PORT", 8000))
    host = os.getenv("BACKEND_HOST", "0.0.0.0")
    is_dev = os.getenv("ENVIRONMENT", "development").lower() == "development"
    uvicorn.run("app.main:app", host=host, port=port, reload=is_dev)
