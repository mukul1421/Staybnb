"""Photo storage: Supabase if configured, otherwise the local disk.

Files are named by us and typed by content, not by name.
"""
import uuid

from app.core.config import settings
from app.core.errors import AppError, invalid
from app.services import supabase

MAX_BYTES = 5 * 1024 * 1024
CONTENT_TYPES = {"jpg": "image/jpeg", "png": "image/png", "webp": "image/webp"}


def _extension(data: bytes) -> str | None:
    if data.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


def save_photo(data: bytes) -> str:
    if len(data) > MAX_BYTES:
        raise AppError(413, "too_large", "Photos must be 5 MB or smaller.")
    extension = _extension(data)
    if extension is None:
        raise invalid("bad_image", "Upload a JPG, PNG or WebP photo.")
    name = f"{uuid.uuid4().hex}.{extension}"
    if settings.supabase_storage_enabled:
        return supabase.upload_photo(name, data, CONTENT_TYPES[extension])
    settings.upload_dir.mkdir(parents=True, exist_ok=True)
    (settings.upload_dir / name).write_bytes(data)
    return f"/api/v1/uploads/{name}"
