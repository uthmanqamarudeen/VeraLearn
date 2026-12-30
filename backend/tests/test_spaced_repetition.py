"""
Unit Tests for Spaced Repetition (SM-2) Engine and Mastery Tiers
"""

from datetime import datetime, timezone
from app.core.spaced_repetition import (
    SpacedRepetitionState,
    calculate_sm2_update,
    evaluate_binary_attempt,
)


def test_initial_state_defaults_to_unfamiliar():
    state = SpacedRepetitionState()
    assert state.status == "unfamiliar"
    assert state.repetitions == 0
    assert state.ease_factor == 2.5
    assert state.interval_days == 0
    assert state.next_review_at.tzinfo == timezone.utc


def test_first_successful_review_promotes_to_learning():
    initial = SpacedRepetitionState()
    updated = evaluate_binary_attempt(initial, is_correct=True)

    assert updated.status == "learning"
    assert updated.repetitions == 1
    assert updated.interval_days == 1
    assert updated.last_reviewed_at is not None
    assert updated.last_reviewed_at.tzinfo == timezone.utc


def test_second_and_third_successful_reviews_promote_to_familiar():
    state = evaluate_binary_attempt(SpacedRepetitionState(), is_correct=True)
    assert state.status == "learning"

    state = evaluate_binary_attempt(state, is_correct=True)
    assert state.status == "familiar"
    assert state.repetitions == 2
    assert state.interval_days == 6

    state = evaluate_binary_attempt(state, is_correct=True)
    assert state.status == "familiar"
    assert state.repetitions == 3
    assert state.interval_days > 6


def test_fourth_successful_review_promotes_to_mastered():
    state = SpacedRepetitionState()
    for _ in range(4):
        state = evaluate_binary_attempt(state, is_correct=True)

    assert state.status == "mastered"
    assert state.repetitions == 4
    assert state.interval_days >= 15


def test_failed_attempt_drops_item_back_to_unfamiliar():
    state = SpacedRepetitionState()
    state = evaluate_binary_attempt(state, is_correct=True)
    state = evaluate_binary_attempt(state, is_correct=True)
    assert state.status == "familiar"

    failed_state = evaluate_binary_attempt(state, is_correct=False)
    assert failed_state.status == "unfamiliar"
    assert failed_state.repetitions == 0
    assert failed_state.interval_days == 0


def test_quality_clamping_and_ease_factor_floor():
    fixed_time = datetime(2026, 1, 1, 12, 0, tzinfo=timezone.utc)
    state = SpacedRepetitionState(ease_factor=1.35)

    # Below 0 clamps to 0; ease factor never drops below 1.3
    failed = calculate_sm2_update(state, quality=-5, review_time=fixed_time)
    assert failed.ease_factor == 1.3
    assert failed.repetitions == 0
    assert failed.next_review_at == fixed_time

    # Above 5 clamps to 5 and raises ease factor
    easy = calculate_sm2_update(state, quality=99, review_time=fixed_time)
    assert easy.ease_factor == 1.45
    assert easy.repetitions == 1
    assert easy.interval_days == 1


def test_binary_was_easy_increases_ease_factor():
    initial = SpacedRepetitionState()
    good = evaluate_binary_attempt(initial, is_correct=True, was_easy=False)
    easy = evaluate_binary_attempt(initial, is_correct=True, was_easy=True)

    assert easy.ease_factor > good.ease_factor
