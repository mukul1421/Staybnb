"""The two Supabase features we use: checking who signed in, and storing photos.

Both are optional. Without SUPABASE_URL, sign-in is the local demo version and
photos are kept on disk.
"""
from dataclasses import dataclass

import httpx

from app.core.config import settings
from app.core.errors import AppError

TIMEOUT = 15.0


def unavailable() -> AppError:
    return AppError(503, "supabase_unavailable", "Sign-in is unavailable. Try again shortly.")


@dataclass(frozen=True)
class Identity:
    email: str
    name: str
    avatar_url: str | None


def verify_token(access_token: str) -> Identity:
    """Ask Supabase who this token belongs to. Nothing sent by the browser is trusted."""
    if not settings.supabase_auth_enabled:
        raise AppError(404, "not_configured", "Social sign-in isn't set up on this server.")
    try:
        response = httpx.get(
            f"{settings.supabase_url}/auth/v1/user", timeout=TIMEOUT,
            headers={
                "apikey": settings.supabase_publishable_key,
                "Authorization": f"Bearer {access_token}",
            },
        )
    except httpx.HTTPError as error:
        raise unavailable() from error
    if response.status_code in (401, 403):
        raise AppError(401, "invalid_token", "That sign-in has expired. Please try again.")
    if response.status_code != 200:
        raise unavailable()

    user = response.json()
    email = (user.get("email") or "").lower()
    if not email or not user.get("email_confirmed_at"):
        raise AppError(403, "email_unconfirmed", "Confirm your email address, then log in.")
    profile = user.get("user_metadata") or {}
    name = profile.get("full_name") or profile.get("name") or email.split("@")[0]
    avatar = profile.get("avatar_url") or profile.get("picture")
    return Identity(
        email=email, name=str(name).strip()[:80],
        avatar_url=avatar if isinstance(avatar, str) and avatar.startswith("https://") else None,
    )


def upload_photo(name: str, data: bytes, content_type: str) -> str:
    """Store in the public bucket and return its address."""
    path = f"{settings.supabase_bucket}/{name}"
    try:
        response = httpx.post(
            f"{settings.supabase_url}/storage/v1/object/{path}", content=data, timeout=TIMEOUT,
            headers={
                "apikey": settings.supabase_secret_key,
                "Authorization": f"Bearer {settings.supabase_secret_key}",
                "Content-Type": content_type,
            },
        )
        response.raise_for_status()
    except httpx.HTTPError as error:
        raise AppError(503, "upload_failed", "We couldn't store that photo. Try again.") from error
    return f"{settings.supabase_url}/storage/v1/object/public/{path}"
