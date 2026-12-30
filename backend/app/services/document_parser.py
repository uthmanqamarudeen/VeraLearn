"""
Universal Document Ingestion & Parser
Extracts clean, structured text and slide metadata from PDFs and lecture decks.
"""

from dataclasses import dataclass
import os
import pymupdf

MAX_PDF_SIZE_BYTES = 20 * 1024 * 1024  # 20 MB
MAX_PDF_PAGES = 300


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
    def parse_pdf_bytes(cls, pdf_bytes: bytes, filename: str | None = "document.pdf") -> ParsedDocument:
        if not pdf_bytes:
            raise ValueError("Uploaded PDF file is empty.")
        if len(pdf_bytes) > MAX_PDF_SIZE_BYTES:
            raise ValueError(f"PDF exceeds maximum allowed size of {MAX_PDF_SIZE_BYTES // (1024 * 1024)} MB.")
        if not pdf_bytes.lstrip()[:5].startswith(b"%PDF-"):
            raise ValueError("Invalid file format. Only valid PDF documents are supported.")

        safe_name = os.path.basename((filename or "document.pdf").replace("\\", "/")) or "document.pdf"
        suggested_title = safe_name.removesuffix(".pdf").removesuffix(".PDF").replace("_", " ").strip().title() or "Study Material"

        pages: list[PageContent] = []
        all_text_parts: list[str] = []

        try:
            with pymupdf.open(stream=pdf_bytes, filetype="pdf") as doc:
                total_pages = len(doc)
                if total_pages == 0:
                    raise ValueError("PDF contains no pages.")
                if total_pages > MAX_PDF_PAGES:
                    raise ValueError(f"PDF exceeds maximum allowed page limit of {MAX_PDF_PAGES} pages.")

                for page_idx in range(total_pages):
                    page = doc[page_idx]
                    page_text = page.get_text("text").strip()
                    if not page_text:
                        continue

                    lines = [line.strip() for line in page_text.splitlines() if line.strip()]
                    page_title = lines[0] if lines else f"Page {page_idx + 1}"

                    if page_idx == 0 and lines:
                        candidate_title = " - ".join(lines[:2])
                        if 0 < len(candidate_title) < 100:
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
        except ValueError:
            raise
        except Exception as exc:
            raise ValueError("Unable to parse PDF document. The file may be corrupted or encrypted.") from exc

        full_text = "\n\n".join(all_text_parts)
        if not full_text.strip():
            raise ValueError("No extractable text found in PDF (scanned image-only PDFs are not yet supported).")

        total_tokens = cls.estimate_tokens(full_text)

        return ParsedDocument(
            total_pages=total_pages,
            full_text=full_text,
            pages=pages,
            total_token_estimate=total_tokens,
            suggested_title=suggested_title,
        )

    @classmethod
    def parse_pdf_file(cls, file_path: str) -> ParsedDocument:
        with open(file_path, "rb") as f:
            return cls.parse_pdf_bytes(f.read(), filename=os.path.basename(file_path))
