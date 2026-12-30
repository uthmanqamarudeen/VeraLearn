"""
Deterministic offline unit tests for DocumentParser using in-memory PDFs.
"""

import pymupdf
import pytest

from app.services.document_parser import DocumentParser, MAX_PDF_SIZE_BYTES


def _build_pdf_bytes(page_texts: list[str]) -> bytes:
    with pymupdf.open() as doc:
        for text in page_texts:
            page = doc.new_page()
            if text:
                page.insert_text((72, 72), text)
        return doc.tobytes()


def test_parse_valid_multipage_pdf():
    pdf_bytes = _build_pdf_bytes([
        "Mammalian Anatomy\nCore Principles of Structure and Function",
        "Muscular System\nTroponin binds calcium ions during contraction.",
    ])
    parsed = DocumentParser.parse_pdf_bytes(pdf_bytes, filename="lecture_01.pdf")

    assert parsed.total_pages == 2
    assert len(parsed.pages) == 2
    assert parsed.total_token_estimate > 0
    assert "Mammalian Anatomy" in parsed.suggested_title
    assert "Troponin binds calcium ions" in parsed.full_text


def test_parse_rejects_empty_bytes():
    with pytest.raises(ValueError, match="empty"):
        DocumentParser.parse_pdf_bytes(b"", filename="empty.pdf")


def test_parse_rejects_non_pdf_bytes():
    with pytest.raises(ValueError, match="Invalid file format"):
        DocumentParser.parse_pdf_bytes(b"not a pdf file at all", filename="fake.pdf")


def test_parse_rejects_oversized_pdf():
    oversized = b"%PDF-1.4\n" + (b"x" * MAX_PDF_SIZE_BYTES)
    with pytest.raises(ValueError, match="maximum allowed size"):
        DocumentParser.parse_pdf_bytes(oversized, filename="huge.pdf")


def test_parse_rejects_pdf_without_extractable_text():
    pdf_bytes = _build_pdf_bytes([""])
    with pytest.raises(ValueError, match="No extractable text"):
        DocumentParser.parse_pdf_bytes(pdf_bytes, filename="blank.pdf")


def test_parse_rejects_corrupt_pdf_bytes():
    with pytest.raises(ValueError, match="Unable to parse"):
        DocumentParser.parse_pdf_bytes(b"%PDF-1.4\ncorrupted garbage", filename="bad.pdf")
