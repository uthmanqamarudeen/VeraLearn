"""
Interactive Conversational Tutor API
Provides SSE streaming responses and written answer grading.
"""

from uuid import UUID
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from ...schemas import (
    TutorChatRequest,
    TutorChatResponse,
    WrittenEvaluationRequest,
    WrittenEvaluationResponse,
)
from ...services.llm import LLMRouter
from ...core.supabase_client import get_supabase_client

router = APIRouter(prefix="/tutor", tags=["Interactive AI Tutor"])


async def get_study_set_context(study_set_id: UUID) -> str:
    supabase = get_supabase_client()
    if supabase:
        res = (
            supabase.table("source_documents")
            .select("extracted_text")
            .eq("study_set_id", str(study_set_id))
            .limit(1)
            .execute()
        )
        if res.data and res.data[0].get("extracted_text"):
            return res.data[0]["extracted_text"]

        notes = (
            supabase.table("notes")
            .select("content_markdown")
            .eq("study_set_id", str(study_set_id))
            .limit(1)
            .execute()
        )
        if notes.data and notes.data[0].get("content_markdown"):
            return notes.data[0]["content_markdown"]

    return "Mammalian Anatomy and Physiology course material."


@router.post("/chat/stream")
async def stream_tutor_response(request: TutorChatRequest):
    context_text = await get_study_set_context(request.study_set_id)
    provider = LLMRouter.get_provider()

    async def event_generator():
        try:
            async for token in provider.stream_tutor_chat(
                context_text=context_text,
                history=request.history,
                user_message=request.message,
            ):
                yield f"data: {token}\n\n"
            yield "data: [DONE]\n\n"
        except Exception as e:
            yield f"data: [ERROR: {str(e)}]\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")


@router.post("/evaluate-written", response_model=WrittenEvaluationResponse)
async def evaluate_written_test_answer(request: WrittenEvaluationRequest):
    provider = LLMRouter.get_provider()
    return await provider.evaluate_written_answer(
        question=request.question_prompt,
        model_answer=request.model_answer,
        student_answer=request.student_response,
    )
