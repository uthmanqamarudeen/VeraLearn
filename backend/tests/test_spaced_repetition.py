"""
Unit Tests for Spaced Repetition (SM-2) Engine and Mastery Tiers
"""

from datetime import datetime, timezone
import pytest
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


def test_first_successful_review_promotes_to_learning():
    initial = SpacedRepetitionState()
    updated = evaluate_binary_attempt(initial, is_correct=True)

    assert updated.status == "learning"
    assert updated.repetitions == 1
    assert updated.interval_days == 1
    assert updated.last_reviewed_at is not None


def test_second_and_third_successful_reviews_promote_to_familiar():
    # Repetition 1
    state = evaluate_binary_attempt(SpacedRepetitionState(), is_correct=True)
    assert state.status == "learning"

    # Repetition 2
    state = evaluate_binary_attempt(state, is_correct=True)
    assert state.status == "familiar"
    assert state.repetitions == 2
    assert state.interval_days == 6

    # Repetition 3
    state = evaluate_binary_attempt(state, is_correct=True)
    assert state.status == "familiar"
    assert state.repetitions == 3
    assert state.interval_days > 6


def test_fourth_successful_review_promotes_to_mastered():
    state = SpacedRepetitionState()
    # 4 consecutive successful reviews
    for _ in range(4):
        state = evaluate_binary_attempt(state, is_correct=True)

    assert state.status == "mastered"
    assert state.repetitions == 4
    assert state.interval_days >= 15


def test_failed_attempt_drops_item_back_to_unfamiliar():
    # Progress to familiar first
    state = SpacedRepetitionState()
    state = evaluate_binary_attempt(state, is_correct=True)
    state = evaluate_binary_attempt(state, is_correct=True)
    assert state.status == "familiar"

    # Fail
    failed_state = evaluate_binary_attempt(state, is_correct=False)
    assert failed_state.status == "unfamiliar"
    assert failed_state.repetitions == 0
    assert failed_state.interval_days == 0
