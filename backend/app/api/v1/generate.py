"""
On-Demand Generation API
Orchestrates parallel or selective generation of Notes, Flashcards, Quiz, Cloze, Written, and Tutor Lesson.
"""

from uuid import UUID
from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from ...schemas import OnDemandGenerationRequest
from ...services.document_parser import DocumentParser
from ...services.llm import LLMRouter
from ...core.supabase_client import get_supabase_client

router = APIRouter(prefix="/generate", tags=["On-Demand Generation Engine"])


@router.post("/on-demand")
async def generate_selected_methods(request: OnDemandGenerationRequest):
    """Generates only the specific study methods requested by the student."""
    supabase = get_supabase_client()
    provider = LLMRouter.get_provider()

    # Retrieve source text
    source_text = ""
    title = "Study Material"
    if supabase:
        doc = (
            supabase.table("source_documents")
            .select("extracted_text, file_name")
            .eq("study_set_id", str(request.study_set_id))
            .limit(1)
            .execute()
        )
        if doc.data:
            source_text = doc.data[0].get("extracted_text", "")
            title = doc.data[0].get("file_name", "Study Material").replace(".pdf", "")

    if not source_text:
        raise HTTPException(status_code=404, detail="Source document content not found")

    results = {}

    for method in request.selected_methods:
        if method == "notes":
            notes = await provider.generate_notes(
                content=source_text, title=title, language=request.language
            )
            results["notes"] = notes
            if supabase:
                supabase.table("notes").upsert(
                    {
                        "study_set_id": str(request.study_set_id),
                        "title": notes.title,
                        "content_markdown": notes.content_markdown,
                        "sections": [s.model_dump() for s in notes.sections],
                    }
                ).execute()

        elif method == "flashcards":
            fc_output = await provider.generate_flashcards(
                content=source_text, title=title, target_count=35, language=request.language
            )
            results["flashcards"] = fc_output.flashcards
            if supabase:
                cards_payload = [
                    {
                        "study_set_id": str(request.study_set_id),
                        "question": c.question,
                        "answer": c.answer,
                        "topic_tag": c.topic_tag,
                        "order_index": idx,
                    }
                    for idx, c in enumerate(fc_output.flashcards)
                ]
                supabase.table("flashcards").insert(cards_payload).execute()

        elif method == "quiz":
            quiz_output = await provider.generate_quiz(
                content=source_text, title=title, target_count=30, language=request.language
            )
            results["quiz"] = quiz_output.questions
            if supabase:
                quiz_payload = [
                    {
                        "study_set_id": str(request.study_set_id),
                        "question": q.question,
                        "options": q.options,
                        "correct_option_index": q.correct_option_index,
                        "explanation": q.explanation,
                        "topic_tag": q.topic_tag,
                        "order_index": idx,
                    }
                    for idx, q in enumerate(quiz_output.questions)
                ]
                supabase.table("quiz_questions").insert(quiz_payload).execute()

        elif method == "fill_in_blanks":
            blanks_output = await provider.generate_fill_in_blanks(
                content=source_text, title=title, target_count=25, language=request.language
            )
            results["fill_in_blanks"] = blanks_output.items
            if supabase:
                blanks_payload = [
                    {
                        "study_set_id": str(request.study_set_id),
                        "prompt_with_blank": b.prompt_with_blank,
                        "blank_answer": b.blank_answer,
                        "full_sentence": b.full_sentence,
                        "hint": b.hint,
                        "topic_tag": b.topic_tag,
                        "order_index": idx,
                    }
                    for idx, b in enumerate(blanks_output.items)
                ]
                supabase.table("fill_in_blanks").insert(blanks_payload).execute()

        elif method == "written_test":
            written_output = await provider.generate_written_test(
                content=source_text, title=title, target_count=20, language=request.language
            )
            results["written_test"] = written_output.questions
            if supabase:
                written_payload = [
                    {
                        "study_set_id": str(request.study_set_id),
                        "prompt": w.prompt,
                        "model_answer": w.model_answer,
                        "explanation": w.explanation,
                        "topic_tag": w.topic_tag,
                        "order_index": idx,
                    }
                    for idx, w in enumerate(written_output.questions)
                ]
                supabase.table("written_questions").insert(written_payload).execute()

        elif method == "tutor_lesson":
            lesson = await provider.generate_tutor_lesson(
                content=source_text, title=title, language=request.language
            )
            results["tutor_lesson"] = lesson
            if supabase:
                supabase.table("tutor_lessons").upsert(
                    {
                        "study_set_id": str(request.study_set_id),
                        "title": lesson.title,
                        "content_markdown": lesson.content_markdown,
                        "analogies": [a.model_dump() for a in lesson.analogies],
                        "think_about_it_prompts": lesson.think_about_it_prompts,
                        "summary": lesson.summary,
                    }
                ).execute()

    return {"status": "success", "generated_methods": list(results.keys()), "data": results}


@router.post("/upload")
async def upload_document_and_create_set(
    file: UploadFile = File(...),
    user_id: str = Form(...),
    selected_methods: str = Form("notes,flashcards,quiz"),  # comma-separated list
    language: str = Form("English"),
):
    """Uploads a PDF, parses text and slides, registers in DB, and begins generation."""
    contents = await file.read()
    parsed_doc = DocumentParser.parse_pdf_bytes(contents, filename=file.filename)

    supabase = get_supabase_client()
    study_set_id = None

    if supabase:
        # 1. Create Study Set
        study_set_res = (
            supabase.table("study_sets")
            .insert(
                {
                    "user_id": user_id,
                    "title": parsed_doc.suggested_title,
                    "language": language,
                }
            )
            .execute()
        )
        if study_set_res.data:
            study_set_id = study_set_res.data[0]["id"]

        # 2. Store document record
        if study_set_id:
            supabase.table("source_documents").insert(
                {
                    "study_set_id": study_set_id,
                    "file_name": file.filename,
                    "storage_path": f"{user_id}/{study_set_id}/{file.filename}",
                    "file_size_bytes": len(contents),
                    "extracted_text": parsed_doc.full_text,
                    "extracted_tokens": parsed_doc.total_token_estimate,
                    "page_count": parsed_doc.total_pages,
                }
            ).execute()

    methods_list = [m.strip() for m in selected_methods.split(",") if m.strip()]

    return {
        "study_set_id": study_set_id,
        "title": parsed_doc.suggested_title,
        "pages": parsed_doc.total_pages,
        "estimated_tokens": parsed_doc.total_token_estimate,
        "selected_methods": methods_list,
    }
