"""
Lightweight standard library test runner (does not require external pytest)
"""

import sys
import os

# Ensure backend root is on sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.core.spaced_repetition import (
    SpacedRepetitionState,
    calculate_sm2_update,
    evaluate_binary_attempt,
)


def run_all():
    print("Testing Initial State...")
    state = SpacedRepetitionState()
    assert state.status == "unfamiliar", f"Expected unfamiliar, got {state.status}"
    assert state.repetitions == 0
    assert state.ease_factor == 2.5
    assert state.interval_days == 0
    print("  [PASS]")

    print("Testing First Correct Review -> Learning...")
    state = evaluate_binary_attempt(state, is_correct=True)
    assert state.status == "learning", f"Expected learning, got {state.status}"
    assert state.repetitions == 1
    assert state.interval_days == 1
    print("  [PASS]")

    print("Testing Subsequent Reviews -> Familiar...")
    state = evaluate_binary_attempt(state, is_correct=True)
    assert state.status == "familiar", f"Expected familiar, got {state.status}"
    assert state.repetitions == 2
    assert state.interval_days == 6

    state = evaluate_binary_attempt(state, is_correct=True)
    assert state.status == "familiar"
    assert state.repetitions == 3
    print("  [PASS]")

    print("Testing 4th Review -> Mastered...")
    state = evaluate_binary_attempt(state, is_correct=True)
    assert state.status == "mastered", f"Expected mastered, got {state.status}"
    assert state.repetitions == 4
    assert state.interval_days >= 14
    print("  [PASS]")

    print("Testing Failure Drops back to Unfamiliar...")
    failed = evaluate_binary_attempt(state, is_correct=False)
    assert failed.status == "unfamiliar", f"Expected unfamiliar, got {failed.status}"
    assert failed.repetitions == 0
    assert failed.interval_days == 0
    print("  [PASS]")

    print("\nALL SPACED REPETITION / SM-2 TESTS PASSED PERFECTLY! [OK]")


if __name__ == "__main__":
    run_all()
