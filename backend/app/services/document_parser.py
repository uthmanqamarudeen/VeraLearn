"""
Universal Document Ingestion & Parser
Extracts clean, structured text and slide metadata from PDFs and lecture decks.
"""

from dataclasses import dataclass
import re
from typing import BinaryIO
import pymupdf


@dataclass
class PageContent:
    page_number: int
    title: str | None
    text: str
    token_estimate: int


@dataclass
class ParsedDocument:
    total_pages: int
    full_text: str
    pages: list[PageContent]
    total_token_estimate: int
    suggested_title: str


class DocumentParser:
    """General-purpose document parser designed to handle lecture slides and textbooks."""

    @staticmethod
    def estimate_tokens(text: str) -> int:
        """Heuristic estimation: ~4 chars per token for English text."""
        return max(1, len(text) // 4)

    @classmethod
    def parse_pdf_bytes(cls, pdf_bytes: bytes, filename: str = "document.pdf") -> ParsedDocument:
        doc = pymupdf.open(stream=pdf_bytes, filetype="pdf")
        pages: list[PageContent] = []
        all_text_parts: list[str] = []

        suggested_title = filename.replace(".pdf", "").replace("_", " ").title()

        for page_idx in range(len(doc)):
            page = doc[page_idx]
            page_text = page.get_text("text").strip()
            if not page_text:
                continue

            lines = [line.strip() for line in page_text.splitlines() if line.strip()]
            page_title = lines[0] if lines else f"Page {page_idx + 1}"

            # If page 1 has strong title cues, adopt it as document title
            if page_idx == 0 and lines:
                candidate_title = " - ".join(lines[:2])
                if len(candidate_title) < 100:
                    suggested_title = candidate_title

            clean_text = "\n".join(lines)
            tokens = cls.estimate_tokens(clean_text)

            pages.append(
                PageContent(
                    page_number=page_idx + 1,
                    title=page_title,
                    text=clean_text,
                    token_estimate=tokens,
                )
            )
            all_text_parts.append(f"--- [Slide / Page {page_idx + 1}] ---\n{clean_text}")

        full_text = "\n\n".join(all_text_parts)
        total_tokens = cls.estimate_tokens(full_text)

        return ParsedDocument(
            total_pages=len(doc),
            full_text=full_text,
            pages=pages,
            total_token_estimate=total_tokens,
            suggested_title=suggested_title,
        )

    @classmethod
    def parse_pdf_file(cls, file_path: str) -> ParsedDocument:
        with open(file_path, "rb") as f:
            return cls.parse_pdf_bytes(f.read(), filename=file_path.split("/")[-1].split("\\")[-1])
