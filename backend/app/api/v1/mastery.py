"""
Mastery & Spaced Repetition API
Handles SM-2 active recall progression across all question types.
"""

from typing import Literal
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from ...core.security import (
    AuthenticatedUser,
    rate_limit,
    require_auth,
    verify_study_set_ownership,
)
from ...core.spaced_repetition import (
    MasteryTier,
    SpacedRepetitionState,
    calculate_sm2_update,
    evaluate_binary_attempt,
)
from ...core.supabase_client import get_supabase_client
from ...schemas import StudySetMasterySummary

router = APIRouter(prefix="/mastery", tags=["Mastery & Spaced Repetition"])

ItemType = Literal["flashcard", "quiz", "fill_in_blank", "written"]


class MasteryUpdateRequest(BaseModel):
    study_set_id: UUID
    item_type: ItemType
    item_id: UUID
    is_correct: bool
    was_easy: bool = False
    quality_score: int | None = Field(
        None, ge=0, le=5, description="Optional granular SM-2 score (0 to 5)"
    )


class MasteryUpdateResponse(BaseModel):
    item_id: UUID
    new_status: MasteryTier
    repetitions: int
    interval_days: int
    ease_factor: float
    next_review_at: str


@router.post("/attempt", response_model=MasteryUpdateResponse)
async def record_study_attempt(
    request: MasteryUpdateRequest,
    current_user: AuthenticatedUser = Depends(require_auth),
    _rl: None = Depends(rate_limit(60, 60)),
):
    supabase = get_supabase_client()
    current_state = SpacedRepetitionState()
    user_id_str = str(current_user.user_id)

    if supabase:
        verify_study_set_ownership(supabase, request.study_set_id, current_user.user_id)

        existing = (
            supabase.table("item_mastery")
            .select("*")
            .eq("user_id", user_id_str)
            .eq("item_type", request.item_type)
            .eq("item_id", str(request.item_id))
            .execute()
        )
        if existing.data:
            row = existing.data[0]
            current_state = SpacedRepetitionState(
                repetitions=row.get("repetitions", 0),
                ease_factor=row.get("ease_factor", 2.5),
                interval_days=row.get("interval_days", 0),
                status=row.get("status", "unfamiliar"),
            )

    # Compute SM-2 update authoritatively on the server
    if request.quality_score is not None:
        updated = calculate_sm2_update(current_state, request.quality_score)
    else:
        updated = evaluate_binary_attempt(current_state, request.is_correct, request.was_easy)

    if supabase:
        supabase.table("item_mastery").upsert(
            {
                "user_id": user_id_str,
                "study_set_id": str(request.study_set_id),
                "item_type": request.item_type,
                "item_id": str(request.item_id),
                "status": updated.status,
                "repetitions": updated.repetitions,
                "ease_factor": updated.ease_factor,
                "interval_days": updated.interval_days,
                "next_review_at": updated.next_review_at.isoformat(),
                "last_reviewed_at": updated.last_reviewed_at.isoformat()
                if updated.last_reviewed_at
                else None,
            },
            on_conflict="user_id,item_type,item_id",
        ).execute()

    return MasteryUpdateResponse(
        item_id=request.item_id,
        new_status=updated.status,
        repetitions=updated.repetitions,
        interval_days=updated.interval_days,
        ease_factor=updated.ease_factor,
        next_review_at=updated.next_review_at.isoformat(),
    )


@router.get("/summary/{study_set_id}", response_model=StudySetMasterySummary)
async def get_study_set_mastery_summary(
    study_set_id: UUID,
    current_user: AuthenticatedUser = Depends(require_auth),
    _rl: None = Depends(rate_limit(60, 60)),
):
    supabase = get_supabase_client()
    if not supabase:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is not configured.",
        )

    verify_study_set_ownership(supabase, study_set_id, current_user.user_id)

    res = (
        supabase.table("item_mastery")
        .select("status")
        .eq("study_set_id", str(study_set_id))
        .eq("user_id", str(current_user.user_id))
        .execute()
    )

    counts = {"unfamiliar": 0, "learning": 0, "familiar": 0, "mastered": 0}
    for row in res.data:
        item_status = row.get("status", "unfamiliar")
        if item_status in counts:
            counts[item_status] += 1

    total = sum(counts.values())
    return StudySetMasterySummary(
        unfamiliar=counts["unfamiliar"],
        learning=counts["learning"],
        familiar=counts["familiar"],
        mastered=counts["mastered"],
        total_questions=total,
    )
