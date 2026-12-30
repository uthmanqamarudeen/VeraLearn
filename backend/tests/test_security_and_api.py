"""
Security Policy, Authentication, Authorization, Rate-Limiting & API Contract Tests.
"""

from datetime import datetime, timedelta, timezone
from uuid import uuid4

from fastapi.testclient import TestClient
import jwt
import pymupdf
import pytest

from app.core.security import (
    ENDPOINT_ACCESS_POLICY,
    RateLimiter,
    reset_rate_limiter,
    sanitize_filename,
)
from app.main import app

TEST_JWT_SECRET = "unit-test-only-hs256-secret-key-32-bytes!!"


class _FakeResponse:
    def __init__(self, data):
        self.data = data


class _FakeTable:
    def __init__(self, store: dict, name: str):
        self.store = store
        self.name = name
        self._filters: list[tuple[str, object]] = []
        self._op = "select"
        self._payload = None

    def select(self, *_args):
        self._op = "select"
        return self

    def insert(self, payload):
        self._op = "insert"
        self._payload = payload
        return self

    def upsert(self, payload, **_kwargs):
        self._op = "upsert"
        self._payload = payload
        return self

    def eq(self, key: str, value):
        self._filters.append((key, str(value)))
        return self

    def limit(self, *_args):
        return self

    def execute(self):
        rows = self.store.setdefault(self.name, [])
        if self._op == "select":
            matched = [
                r for r in rows if all(str(r.get(k)) == v for k, v in self._filters)
            ]
            return _FakeResponse(matched)
        if self._op == "insert":
            items = self._payload if isinstance(self._payload, list) else [self._payload]
            inserted = []
            for item in items:
                record = {**item}
                record.setdefault("id", str(uuid4()))
                rows.append(record)
                inserted.append(record)
            return _FakeResponse(inserted)
        if self._op == "upsert":
            record = {**self._payload}
            rows.append(record)
            return _FakeResponse([record])
        return _FakeResponse([])


class _FakeSupabase:
    def __init__(self, initial: dict | None = None):
        self.store = initial or {}

    def table(self, name: str):
        return _FakeTable(self.store, name)


def _make_token(user_id: str, secret: str = TEST_JWT_SECRET, expired: bool = False) -> str:
    now = datetime.now(timezone.utc)
    exp = now - timedelta(minutes=5) if expired else now + timedelta(minutes=30)
    return jwt.encode(
        {
            "sub": user_id,
            "email": "learner@example.com",
            "aud": "authenticated",
            "role": "authenticated",
            "exp": exp,
        },
        secret,
        algorithm="HS256",
    )


def _make_pdf_bytes(text: str = "Intro Slide\nCell Biology Basics") -> bytes:
    with pymupdf.open() as doc:
        page = doc.new_page()
        page.insert_text((72, 72), text)
        return doc.tobytes()


@pytest.fixture(autouse=True)
def _setup_env(monkeypatch):
    reset_rate_limiter()
    monkeypatch.setenv("SUPABASE_JWT_SECRET", TEST_JWT_SECRET)
    monkeypatch.delenv("NEXT_PUBLIC_SUPABASE_URL", raising=False)
    monkeypatch.delenv("SUPABASE_URL", raising=False)
    monkeypatch.delenv("SUPABASE_SERVICE_ROLE_KEY", raising=False)
    monkeypatch.delenv("NEXT_PUBLIC_SUPABASE_ANON_KEY", raising=False)


def test_all_registered_routes_match_access_policy():
    registered = set()
    schema = app.openapi()
    for path, path_item in schema.get("paths", {}).items():
        for method in path_item.keys():
            upper = method.upper()
            if upper in {"GET", "POST", "PUT", "PATCH", "DELETE"}:
                registered.add((upper, path))

    assert registered == set(ENDPOINT_ACCESS_POLICY.keys())


def test_health_is_public_and_sets_security_headers():
    client = TestClient(app)
    res = client.get("/health")
    assert res.status_code == 200
    assert res.json()["status"] == "healthy"
    assert res.headers["x-content-type-options"] == "nosniff"
    assert res.headers["x-frame-options"] == "DENY"
    assert res.headers["referrer-policy"] == "strict-origin-when-cross-origin"


def test_protected_routes_reject_unauthenticated_and_invalid_tokens():
    client = TestClient(app)
    sid = str(uuid4())
    iid = str(uuid4())
    expired = _make_token(str(uuid4()), expired=True)

    requests = [
        ("POST", "/api/v1/generate/upload", {"files": {"file": ("a.pdf", _make_pdf_bytes(), "application/pdf")}}),
        ("POST", "/api/v1/generate/on-demand", {"json": {"study_set_id": sid, "selected_methods": ["notes"]}}),
        ("POST", "/api/v1/mastery/attempt", {"json": {"study_set_id": sid, "item_type": "flashcard", "item_id": iid, "is_correct": True}}),
        ("GET", f"/api/v1/mastery/summary/{sid}", {}),
        ("POST", "/api/v1/tutor/chat/stream", {"json": {"study_set_id": sid, "message": "Hello"}}),
        ("POST", "/api/v1/tutor/evaluate-written", {"json": {"question_prompt": "Q", "model_answer": "A", "student_response": "S"}}),
    ]

    for method, url, kwargs in requests:
        res_missing = client.request(method, url, **kwargs)
        assert res_missing.status_code == 401, f"Expected 401 for {method} {url}"
        assert res_missing.headers.get("cache-control") == "no-store"

        res_expired = client.request(
            method, url, headers={"Authorization": f"Bearer {expired}"}, **kwargs
        )
        assert res_expired.status_code == 401, f"Expected 401 for expired token on {method} {url}"


def test_ownership_enforcement_blocks_idor_on_summary(monkeypatch):
    owner_id = str(uuid4())
    attacker_id = str(uuid4())
    study_set_id = str(uuid4())

    fake_db = _FakeSupabase(
        {
            "study_sets": [
                {"id": study_set_id, "user_id": owner_id, "title": "Private Notes"}
            ],
            "item_mastery": [
                {"study_set_id": study_set_id, "user_id": owner_id, "status": "mastered"}
            ],
        }
    )
    monkeypatch.setattr("app.api.v1.mastery.get_supabase_client", lambda: fake_db)

    client = TestClient(app)
    attacker_token = _make_token(attacker_id)
    res_idor = client.get(
        f"/api/v1/mastery/summary/{study_set_id}",
        headers={"Authorization": f"Bearer {attacker_token}"},
    )
    assert res_idor.status_code == 404

    owner_token = _make_token(owner_id)
    res_owner = client.get(
        f"/api/v1/mastery/summary/{study_set_id}",
        headers={"Authorization": f"Bearer {owner_token}"},
    )
    assert res_owner.status_code == 200
    assert res_owner.json()["mastered"] == 1
    assert res_owner.json()["total_questions"] == 1


def test_mastery_summary_fails_closed_without_database():
    client = TestClient(app)
    token = _make_token(str(uuid4()))
    res = client.get(
        f"/api/v1/mastery/summary/{uuid4()}",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert res.status_code == 503


def test_upload_validates_pdf_methods_and_sanitizes_filename(monkeypatch):
    user_id = str(uuid4())
    token = _make_token(user_id)
    fake_db = _FakeSupabase()
    monkeypatch.setattr("app.api.v1.generate.get_supabase_client", lambda: fake_db)

    client = TestClient(app)
    headers = {"Authorization": f"Bearer {token}"}

    # Reject invalid study method
    bad_method = client.post(
        "/api/v1/generate/upload",
        headers=headers,
        files={"file": ("slides.pdf", _make_pdf_bytes(), "application/pdf")},
        data={"selected_methods": "notes,podcast"},
    )
    assert bad_method.status_code == 422

    # Reject non-PDF bytes
    bad_pdf = client.post(
        "/api/v1/generate/upload",
        headers=headers,
        files={"file": ("slides.pdf", b"plain text", "application/pdf")},
        data={"selected_methods": "notes"},
    )
    assert bad_pdf.status_code == 400

    # Valid upload sanitizes traversal filename and ignores any client-supplied user_id
    ok = client.post(
        "/api/v1/generate/upload",
        headers=headers,
        files={"file": ("../../evil deck!.pdf", _make_pdf_bytes(), "application/pdf")},
        data={"selected_methods": "notes,flashcards", "user_id": str(uuid4())},
    )
    assert ok.status_code == 200
    assert fake_db.store["study_sets"][0]["user_id"] == user_id
    stored_doc = fake_db.store["source_documents"][0]
    assert ".." not in stored_doc["file_name"]
    assert stored_doc["storage_path"].startswith(f"{user_id}/")


def test_sanitize_filename_strips_paths_and_enforces_pdf():
    assert sanitize_filename("../../etc/passwd") == "passwd.pdf"
    assert sanitize_filename("C:\\secret\\notes final.PDF") == "notes_final.pdf"
    assert sanitize_filename("...") == "document.pdf"


def test_tutor_stream_encodes_json_and_hides_internal_errors(monkeypatch):
    user_id = str(uuid4())
    study_set_id = str(uuid4())
    token = _make_token(user_id)
    fake_db = _FakeSupabase(
        {
            "study_sets": [{"id": study_set_id, "user_id": user_id, "title": "Bio"}],
            "source_documents": [{"study_set_id": study_set_id, "extracted_text": "Cells divide."}],
        }
    )

    class _ExplodingProvider:
        async def stream_tutor_chat(self, **_kwargs):
            yield "Hello "
            raise RuntimeError("SECRET_INTERNAL_DATABASE_STACKTRACE")

    monkeypatch.setattr("app.api.v1.tutor_chat.get_supabase_client", lambda: fake_db)
    monkeypatch.setattr("app.api.v1.tutor_chat.LLMRouter.get_provider", lambda: _ExplodingProvider())

    client = TestClient(app)
    res = client.post(
        "/api/v1/tutor/chat/stream",
        headers={"Authorization": f"Bearer {token}"},
        json={"study_set_id": study_set_id, "message": "Explain mitosis"},
    )
    assert res.status_code == 200
    assert "SECRET_INTERNAL_DATABASE_STACKTRACE" not in res.text
    assert '"token": "Hello "' in res.text
    assert '"error": "Tutor response failed. Please try again."' in res.text


def test_rate_limiter_enforces_limit():
    limiter = RateLimiter()
    assert limiter.check("client-a", max_requests=2, window_seconds=60) is None
    assert limiter.check("client-a", max_requests=2, window_seconds=60) is None
    retry = limiter.check("client-a", max_requests=2, window_seconds=60)
    assert retry is not None and retry >= 1
    assert limiter.check("client-b", max_requests=2, window_seconds=60) is None


def test_mastery_attempt_rejects_invalid_item_type():
    client = TestClient(app)
    token = _make_token(str(uuid4()))
    res = client.post(
        "/api/v1/mastery/attempt",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "study_set_id": str(uuid4()),
            "item_type": "invalid_type",
            "item_id": str(uuid4()),
            "is_correct": True,
        },
    )
    assert res.status_code == 422
