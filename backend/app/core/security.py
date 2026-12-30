"""
Centralized Security Policy, Authentication, Authorization & Rate Limiting
"""

from collections import defaultdict, deque
import os
import re
import threading
import time
from typing import Literal
from uuid import UUID

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from pydantic import BaseModel

from .supabase_client import get_supabase_client

AccessLevel = Literal["PUBLIC", "AUTH", "ADMIN"]

# Explicit access policy matrix covering EVERY backend route.
ENDPOINT_ACCESS_POLICY: dict[tuple[str, str], AccessLevel] = {
    ("GET", "/health"): "PUBLIC",
    ("POST", "/api/v1/generate/upload"): "AUTH",
    ("POST", "/api/v1/generate/on-demand"): "AUTH",
    ("POST", "/api/v1/mastery/attempt"): "AUTH",
    ("GET", "/api/v1/mastery/summary/{study_set_id}"): "AUTH",
    ("POST", "/api/v1/tutor/chat/stream"): "AUTH",
    ("POST", "/api/v1/tutor/evaluate-written"): "AUTH",
}

bearer_scheme = HTTPBearer(auto_error=False)


class AuthenticatedUser(BaseModel):
    user_id: UUID
    email: str | None = None
    role: str = "authenticated"


def _unauthorized(detail: str = "Invalid or missing authentication token") -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


def verify_access_token(token: str) -> AuthenticatedUser:
    """
    Verify a Supabase JWT access token (fail-closed).
    Uses SUPABASE_JWT_SECRET locally when configured, otherwise delegates
    verification to Supabase Auth's get_user endpoint.
    """
    if not token or not token.strip():
        raise _unauthorized("Missing authentication token")

    jwt_secret = os.getenv("SUPABASE_JWT_SECRET", "").strip()
    if jwt_secret and "your_supabase_jwt_secret" not in jwt_secret:
        try:
            payload = jwt.decode(
                token,
                jwt_secret,
                algorithms=["HS256"],
                audience="authenticated",
                options={"require": ["exp", "sub"]},
            )
            user_id = UUID(str(payload["sub"]))
            return AuthenticatedUser(
                user_id=user_id,
                email=payload.get("email"),
                role=str(payload.get("role", "authenticated")),
            )
        except (jwt.PyJWTError, ValueError, KeyError) as exc:
            raise _unauthorized("Invalid or expired authentication token") from exc

    supabase = get_supabase_client()
    if supabase is not None:
        try:
            res = supabase.auth.get_user(token)
            user = getattr(res, "user", None)
            if not user or not getattr(user, "id", None):
                raise _unauthorized("Invalid authentication token")
            return AuthenticatedUser(
                user_id=UUID(str(user.id)),
                email=getattr(user, "email", None),
                role=str(getattr(user, "role", "authenticated") or "authenticated"),
            )
        except HTTPException:
            raise
        except Exception as exc:
            raise _unauthorized("Unable to verify authentication token") from exc

    raise _unauthorized("Authentication service is not configured")


async def require_auth(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> AuthenticatedUser:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise _unauthorized("Bearer authentication token required")
    return verify_access_token(credentials.credentials)


async def require_admin(
    current_user: AuthenticatedUser = Depends(require_auth),
) -> AuthenticatedUser:
    if current_user.role not in {"admin", "service_role"}:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrator privileges required",
        )
    return current_user


def verify_study_set_ownership(supabase, study_set_id: UUID, user_id: UUID) -> dict:
    """
    Ensure the study set exists and belongs to the authenticated user.
    Returns 404 for both missing and foreign sets to avoid IDOR existence leaks.
    """
    res = (
        supabase.table("study_sets")
        .select("id, user_id, title")
        .eq("id", str(study_set_id))
        .eq("user_id", str(user_id))
        .limit(1)
        .execute()
    )
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Study set not found",
        )
    return res.data[0]


class RateLimiter:
    """Thread-safe in-memory sliding-window rate limiter."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str, max_requests: int, window_seconds: int) -> int | None:
        """
        Record a request for `key`. Returns retry-after seconds if limited, else None.
        """
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._hits[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= max_requests:
                retry_after = max(1, int(window_seconds - (now - bucket[0])) + 1)
                return retry_after
            bucket.append(now)
            return None

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


_rate_limiter = RateLimiter()


def reset_rate_limiter() -> None:
    """Clear rate limiter buckets (intended for automated tests)."""
    _rate_limiter.reset()


def rate_limit(max_requests: int, window_seconds: int):
    """FastAPI dependency enforcing a per-route, per-client sliding-window limit."""

    async def _dependency(request: Request) -> None:
        client_host = request.client.host if request.client else "unknown"
        route_path = request.url.path
        bucket_key = f"{client_host}:{route_path}"
        retry_after = _rate_limiter.check(bucket_key, max_requests, window_seconds)
        if retry_after is not None:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Too many requests. Please slow down and try again shortly.",
                headers={"Retry-After": str(retry_after)},
            )

    return _dependency


_UNSAFE_FILENAME_RE = re.compile(r"[^A-Za-z0-9._-]+")


def sanitize_filename(filename: str | None) -> str:
    """
    Strip directory traversal components and unsafe characters from uploaded filenames.
    Always enforces a .pdf extension and maximum length of 120 characters.
    """
    raw = (filename or "document.pdf").replace("\\", "/")
    base = os.path.basename(raw).strip()
    if not base or base in {".", ".."}:
        base = "document.pdf"

    stem, ext = os.path.splitext(base)
    clean_stem = _UNSAFE_FILENAME_RE.sub("_", stem).strip("._-") or "document"
    clean_ext = ".pdf" if ext.lower() != ".pdf" else ".pdf"
    max_stem_len = 120 - len(clean_ext)
    return f"{clean_stem[:max_stem_len]}{clean_ext}"
