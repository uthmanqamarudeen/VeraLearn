"""
Verify PyMuPDF parsing on actual ZOO112 lecture slides
"""

import sys
import os

# Add backend directory to sys.path
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.services.document_parser import DocumentParser

PDF_PATH = os.path.abspath(
    os.path.join(
        os.path.dirname(__file__),
        "..",
        "..",
        "ZOO112 SkinskeletalmuscularsystemsLMS2021a.pdf",
    )
)


def verify():
    print(f"Loading and parsing: {PDF_PATH} ...")
    if not os.path.exists(PDF_PATH):
        print(f"File not found: {PDF_PATH}")
        return

    doc = DocumentParser.parse_pdf_file(PDF_PATH)
    print("Document parsed successfully!")
    print(f"  Title: {doc.suggested_title}")
    print(f"  Total Slides / Pages: {doc.total_pages}")
    print(f"  Estimated Tokens: {doc.total_token_estimate:,}")
    print(f"  Total Characters: {len(doc.full_text):,}")

    print("\nFirst 3 Slide Titles:")
    for page in doc.pages[:3]:
        print(f"  [Slide {page.page_number}] {page.title}")

    assert doc.total_pages > 0, "No pages extracted"
    assert doc.total_token_estimate > 0, "Zero tokens extracted"
    print("\nINGESTION VERIFICATION PASSED! [OK]")


if __name__ == "__main__":
    verify()
