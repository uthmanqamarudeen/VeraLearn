"""
On-Demand Generation API
Orchestrates selective generation of Notes, Flashcards, Quiz, Cloze, Written, and Tutor Lesson.
"""

from typing import get_args
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from ...core.security import (
    AuthenticatedUser,
    rate_limit,
    require_auth,
    sanitize_filename,
    verify_study_set_ownership,
)
from ...core.supabase_client import get_supabase_client
from ...schemas import OnDemandGenerationRequest, StudyMethod
from ...services.document_parser import DocumentParser, MAX_PDF_SIZE_BYTES
from ...services.llm import LLMRouter

router = APIRouter(prefix="/generate", tags=["On-Demand Generation Engine"])

ALLOWED_STUDY_METHODS: set[str] = set(get_args(StudyMethod))


@router.post("/on-demand")
async def generate_selected_methods(
    request: OnDemandGenerationRequest,
    current_user: AuthenticatedUser = Depends(require_auth),
    _rl: None = Depends(rate_limit(10, 60)),
):
    """Generates only the specific study methods requested by the authenticated student."""
    supabase = get_supabase_client()
    if not supabase:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database service is not configured.",
        )

    verify_study_set_ownership(supabase, request.study_set_id, current_user.user_id)

    try:
        provider = LLMRouter.get_provider()
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc

    doc = (
        supabase.table("source_documents")
        .select("extracted_text, file_name")
        .eq("study_set_id", str(request.study_set_id))
        .limit(1)
        .execute()
    )
    if not doc.data or not doc.data[0].get("extracted_text"):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Source document content not found.",
        )

    source_text = doc.data[0]["extracted_text"]
    raw_file_name = doc.data[0].get("file_name") or "Study Material"
    title = raw_file_name.removesuffix(".pdf").removesuffix(".PDF")

    # Preserve order while deduplicating selected methods
    unique_methods = list(dict.fromkeys(request.selected_methods))
    results: dict = {}

    for method in unique_methods:
        if method == "notes":
            notes = await provider.generate_notes(
                content=source_text, title=title, language=request.language
            )
            results["notes"] = notes
            supabase.table("notes").upsert(
                {
                    "study_set_id": str(request.study_set_id),
                    "title": notes.title,
                    "content_markdown": notes.content_markdown,
                    "sections": [s.model_dump() for s in notes.sections],
                },
                on_conflict="study_set_id",
            ).execute()

        elif method == "flashcards":
            fc_output = await provider.generate_flashcards(
                content=source_text, title=title, target_count=35, language=request.language
            )
            results["flashcards"] = fc_output.flashcards
            supabase.table("flashcards").delete().eq("study_set_id", str(request.study_set_id)).execute()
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
            if cards_payload:
                supabase.table("flashcards").insert(cards_payload).execute()

        elif method == "quiz":
            quiz_output = await provider.generate_quiz(
                content=source_text, title=title, target_count=30, language=request.language
            )
            results["quiz"] = quiz_output.questions
            supabase.table("quiz_questions").delete().eq("study_set_id", str(request.study_set_id)).execute()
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
            if quiz_payload:
                supabase.table("quiz_questions").insert(quiz_payload).execute()

        elif method == "fill_in_blanks":
            blanks_output = await provider.generate_fill_in_blanks(
                content=source_text, title=title, target_count=25, language=request.language
            )
            results["fill_in_blanks"] = blanks_output.items
            supabase.table("fill_in_blanks").delete().eq("study_set_id", str(request.study_set_id)).execute()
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
            if blanks_payload:
                supabase.table("fill_in_blanks").insert(blanks_payload).execute()

        elif method == "written_test":
            written_output = await provider.generate_written_test(
                content=source_text, title=title, target_count=20, language=request.language
            )
            results["written_test"] = written_output.questions
            supabase.table("written_questions").delete().eq("study_set_id", str(request.study_set_id)).execute()
            written_payload = [
                {
                    "study_set_id": str(request.study_set_id),
                    "prompt": w.prompt,
                    "model_answer": w.model_answer,
                    "explanation": w.explanation,
                    "rubric_keywords": w.rubric_keywords,
                    "topic_tag": w.topic_tag,
                    "order_index": idx,
                }
                for idx, w in enumerate(written_output.questions)
            ]
            if written_payload:
                supabase.table("written_questions").insert(written_payload).execute()

        elif method == "tutor_lesson":
            lesson = await provider.generate_tutor_lesson(
                content=source_text, title=title, language=request.language
            )
            results["tutor_lesson"] = lesson
            supabase.table("tutor_lessons").upsert(
                {
                    "study_set_id": str(request.study_set_id),
                    "title": lesson.title,
                    "content_markdown": lesson.content_markdown,
                    "analogies": [a.model_dump() for a in lesson.analogies],
                    "think_about_it_prompts": lesson.think_about_it_prompts,
                    "summary": lesson.summary,
                },
                on_conflict="study_set_id",
            ).execute()

    return {"status": "success", "generated_methods": list(results.keys()), "data": results}


@router.post("/upload")
async def upload_document_and_create_set(
    file: UploadFile = File(...),
    selected_methods: str = Form("notes,flashcards,quiz"),
    language: str = Form("English"),
    current_user: AuthenticatedUser = Depends(require_auth),
    _rl: None = Depends(rate_limit(10, 60)),
):
    """Uploads a PDF, validates & extracts text, and registers a study set for the authenticated user."""
    methods_list = list(dict.fromkeys(m.strip() for m in selected_methods.split(",") if m.strip()))
    if not methods_list:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="At least one study method must be selected.",
        )
    invalid_methods = [m for m in methods_list if m not in ALLOWED_STUDY_METHODS]
    if invalid_methods:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Unsupported study method(s): {', '.join(invalid_methods)}",
        )

    clean_language = language.strip()
    if len(clean_language) < 2 or len(clean_language) > 50:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Language must be between 2 and 50 characters.",
        )

    contents = await file.read(MAX_PDF_SIZE_BYTES + 1)
    if len(contents) > MAX_PDF_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"PDF exceeds maximum allowed size of {MAX_PDF_SIZE_BYTES // (1024 * 1024)} MB.",
        )

    safe_filename = sanitize_filename(file.filename)
    try:
        parsed_doc = DocumentParser.parse_pdf_bytes(contents, filename=safe_filename)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    supabase = get_supabase_client()
    study_set_id = None

    if supabase:
        owner_id = str(current_user.user_id)
        study_set_res = (
            supabase.table("study_sets")
            .insert(
                {
                    "user_id": owner_id,
                    "title": parsed_doc.suggested_title,
                    "language": clean_language,
                }
            )
            .execute()
        )
        if study_set_res.data:
            study_set_id = study_set_res.data[0]["id"]

        if study_set_id:
            supabase.table("source_documents").insert(
                {
                    "study_set_id": study_set_id,
                    "file_name": safe_filename,
                    "storage_path": f"{owner_id}/{study_set_id}/{safe_filename}",
                    "file_size_bytes": len(contents),
                    "extracted_text": parsed_doc.full_text,
                    "extracted_tokens": parsed_doc.total_token_estimate,
                    "page_count": parsed_doc.total_pages,
                }
            ).execute()

    return {
        "study_set_id": study_set_id,
        "title": parsed_doc.suggested_title,
        "pages": parsed_doc.total_pages,
        "estimated_tokens": parsed_doc.total_token_estimate,
        "selected_methods": methods_list,
    }
