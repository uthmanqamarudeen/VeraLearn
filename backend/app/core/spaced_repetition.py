"""
Spaced Repetition Engine (SuperMemo SM-2 with 4-Tier Mastery Mapping)
Tracks and schedules student review intervals for active recall.
"""

from dataclasses import dataclass, field
from datetime import datetime, timedelta, timezone
from typing import Literal

MasteryTier = Literal["unfamiliar", "learning", "familiar", "mastered"]


@dataclass
class SpacedRepetitionState:
    repetitions: int = 0
    ease_factor: float = 2.5
    interval_days: int = 0
    status: MasteryTier = "unfamiliar"
    next_review_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    last_reviewed_at: datetime | None = None


def calculate_sm2_update(
    current_state: SpacedRepetitionState,
    quality: int,  # 0 to 5 rating
    review_time: datetime | None = None,
) -> SpacedRepetitionState:
    """
    Computes updated SM-2 parameters and maps them to the 4-tier mastery hierarchy:
    Unfamiliar -> Learning -> Familiar -> Mastered

    Quality Scale:
      5: Perfect recall without hesitation
      4: Correct response after brief consideration
      3: Correct response with significant recall difficulty
      2: Incorrect response, but familiar upon seeing answer
      1: Incorrect response, remembered after review
      0: Complete blackout
    """
    if review_time is None:
        review_time = datetime.now(timezone.utc)

    quality = max(0, min(5, quality))
    repetitions = current_state.repetitions
    ease_factor = current_state.ease_factor
    interval = current_state.interval_days

    # Calculate new ease factor (SM-2 standard formula)
    # EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
    new_ef = ease_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
    new_ef = max(1.3, round(new_ef, 3))

    if quality < 3:
        # Failure: reset repetition chain
        new_repetitions = 0
        new_interval = 0  # Resurfaces today / next study session
        new_status: MasteryTier = "unfamiliar"
    else:
        # Success: increment repetition count and calculate next interval
        if repetitions == 0:
            new_interval = 1
        elif repetitions == 1:
            new_interval = 6
        else:
            new_interval = max(1, round(interval * new_ef))

        new_repetitions = repetitions + 1

        # Map repetitions to VeraLearn's 4-tier mastery badges
        if new_repetitions == 1:
            new_status = "learning"
        elif new_repetitions in (2, 3):
            new_status = "familiar"
        else:
            new_status = "mastered"

    next_review = review_time + timedelta(days=new_interval)

    return SpacedRepetitionState(
        repetitions=new_repetitions,
        ease_factor=new_ef,
        interval_days=new_interval,
        status=new_status,
        next_review_at=next_review,
        last_reviewed_at=review_time,
    )


def evaluate_binary_attempt(
    current_state: SpacedRepetitionState,
    is_correct: bool,
    was_easy: bool = False,
) -> SpacedRepetitionState:
    """Convenience helper for simple correct/incorrect interactions."""
    if is_correct:
        quality = 5 if was_easy else 4
    else:
        quality = 1
    return calculate_sm2_update(current_state, quality)
