from __future__ import annotations

from pathlib import Path
from urllib.parse import quote

from apps.theory.models import MediaType

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
VIDEO_EXTENSIONS = {".mp4", ".webm", ".mov", ".wmv"}
MEDIA_MIME_TYPES = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".mov": "video/quicktime",
    ".wmv": "video/x-ms-wmv",
}


def get_media_type(media_name: str) -> str:
    extension = Path(media_name).suffix.lower()
    if extension in IMAGE_EXTENSIONS:
        return MediaType.IMAGE
    if extension in VIDEO_EXTENSIONS:
        return MediaType.VIDEO
    return ""


def get_media_mime_type(media_name: str) -> str:
    if not media_name:
        return ""
    return MEDIA_MIME_TYPES.get(Path(media_name).suffix.lower(), "")


def build_media_url(media_name: str, media_base_url: str) -> str:
    if not media_name or not media_base_url:
        return ""
    return f"{media_base_url.rstrip('/')}/{quote(media_name, safe='')}"


def build_media_alt(media_name: str, external_id: str) -> str:
    if not media_name:
        return ""
    return f"Materiał do pytania {external_id}"
