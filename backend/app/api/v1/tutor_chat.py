"""
Interactive Conversational Tutor API
Provides SSE streaming responses and written answer grading.
"""

import json
import logging
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from ...core.security import (
    AuthenticatedUser,
    rate_limit,
    require_auth,
    verify_study_set_ownership,
)
from ...core.supabase_client import get_supabase_client
from ...schemas import (
    TutorChatRequest,
    WrittenEvaluationRequest,
    WrittenEvaluationResponse,
)
from ...services.llm import LLMRouter

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/tutor", tags=["Interactive AI Tutor"])


async def get_study_set_context(study_set_id: UUID, user_id: UUID) -> str:
    supabase = get_supabase_client()
    if not supabase:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is not configured.",
        )

    verify_study_set_ownership(supabase, study_set_id, user_id)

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

    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="No course material found for this study set.",
    )


@router.post("/chat/stream")
async def stream_tutor_response(
    request: TutorChatRequest,
    current_user: AuthenticatedUser = Depends(require_auth),
    _rl: None = Depends(rate_limit(30, 60)),
):
    context_text = await get_study_set_context(request.study_set_id, current_user.user_id)
    try:
        provider = LLMRouter.get_provider()
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    async def event_generator():
        try:
            async for token in provider.stream_tutor_chat(
                context_text=context_text,
                history=request.history,
                user_message=request.message,
            ):
                yield f"data: {json.dumps({'token': token})}\n\n"
            yield f"data: {json.dumps({'done': True})}\n\n"
        except Exception:
            logger.exception("Tutor chat stream failed for study_set_id=%s", request.study_set_id)
            yield f"data: {json.dumps({'error': 'Tutor response failed. Please try again.'})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )


@router.post("/evaluate-written", response_model=WrittenEvaluationResponse)
async def evaluate_written_test_answer(
    request: WrittenEvaluationRequest,
    _current_user: AuthenticatedUser = Depends(require_auth),
    _rl: None = Depends(rate_limit(30, 60)),
):
    try:
        provider = LLMRouter.get_provider()
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    return await provider.evaluate_written_answer(
        question=request.question_prompt,
        model_answer=request.model_answer,
        student_answer=request.student_response,
        rubric_keywords=request.rubric_keywords,
    )
