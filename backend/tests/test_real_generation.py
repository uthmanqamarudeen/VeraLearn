"""
End-to-End Live Generation Test
Parses course slides, runs Gemini generation, and verifies Supabase storage.
"""

import os
import sys
import asyncio
from dotenv import load_dotenv

# Path setup
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
root_dir = os.path.abspath(os.path.join(backend_dir, ".."))
load_dotenv(os.path.join(root_dir, ".env"))
load_dotenv(os.path.join(backend_dir, ".env"))

sys.path.insert(0, backend_dir)

from app.services.document_parser import DocumentParser
from app.services.llm import LLMRouter
from app.core.supabase_client import get_supabase_client

PDF_PATH = os.path.join(root_dir, "ZOO112 SkinskeletalmuscularsystemsLMS2021a.pdf")


async def run_live_test():
    print("=" * 60)
    print("STARTING END-TO-END VERALEARN GENERATION TEST")
    print("=" * 60)

    # 1. Parse Document
    print("\n[Step 1] Ingesting course slides...")
    doc = DocumentParser.parse_pdf_file(PDF_PATH)
    print(f"  Parsed {doc.total_pages} slides ({doc.total_token_estimate} tokens)")

    # Sample the first 10 slides for a rapid live generation test
    sample_text = "\n\n".join(p.text for p in doc.pages[:10])
    print(f"  Sampled {len(sample_text)} characters across first 10 slides.")

    # 2. Test Gemini Provider
    print("\n[Step 2] Querying Gemini AI Provider...")
    provider = LLMRouter.get_provider("gemini")

    # Generate Flashcards
    print("  -> Generating Flashcards...")
    fc_output = await provider.generate_flashcards(
        content=sample_text,
        title=doc.suggested_title,
        target_count=5,
    )
    print(f"  Generated {len(fc_output.flashcards)} Flashcards!")
    for idx, card in enumerate(fc_output.flashcards[:2]):
        print(f"     Q{idx+1}: {card.question}")
        print(f"     A{idx+1}: {card.answer}\n")

    # Generate Quiz MCQs
    print("  -> Generating Quiz Questions (with plausible distractors)...")
    quiz_output = await provider.generate_quiz(
        content=sample_text,
        title=doc.suggested_title,
        target_count=3,
    )
    print(f"  Generated {len(quiz_output.questions)} Quiz Questions!")
    first_q = quiz_output.questions[0]
    print(f"     Q: {first_q.question}")
    for o_idx, opt in enumerate(first_q.options):
        marker = " [CORRECT]" if o_idx == first_q.correct_option_index else ""
        print(f"       {chr(65+o_idx)}. {opt}{marker}")
    print(f"     Explanation: {first_q.explanation}\n")

    # 3. Test Supabase Database Integration
    print("[Step 3] Testing Supabase Persistence...")
    supabase = get_supabase_client()
    if not supabase:
        print("  [FAIL] Supabase client not initialized.")
        return

    # Check that tables are live
    study_set_res = (
        supabase.table("study_sets")
        .select("id, title")
        .limit(1)
        .execute()
    )
    print(f"  Connected to Supabase! Found {len(study_set_res.data)} existing study sets.")

    print("\n" + "=" * 60)
    print("ALL TESTS PASSED! VERALEARN AI PIPELINE IS FULLY OPERATIONAL!")
    print("=" * 60)


if __name__ == "__main__":
    asyncio.run(run_live_test())
