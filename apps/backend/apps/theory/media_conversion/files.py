from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from urllib.parse import quote

from django.conf import settings

DEFAULT_SOURCE_EXTENSIONS = (".wmv", ".avi", ".mpg", ".mpeg", ".mov")
DEFAULT_TARGET_EXTENSION = ".mp4"
MP4_MIME_TYPE = "video/mp4"


@dataclass(frozen=True)
class VideoConversion:
    source_title: str
    target_title: str
    source_path: Path
    target_path: Path
    question_ids: tuple[int, ...]


def resolve_media_directory(value: str | None) -> Path:
    if value:
        return Path(value).expanduser().resolve()

    prefix = getattr(settings, "THEORY_MEDIA_STORAGE_PREFIX", "theory/questions")
    return (Path(settings.MEDIA_ROOT) / prefix).resolve()


def normalize_extension(extension: str) -> str:
    normalized = extension.strip().lower()
    if not normalized:
        msg = "Empty file extension is not allowed."
        raise ValueError(msg)
    if not normalized.startswith("."):
        normalized = f".{normalized}"
    return normalized


def normalize_extensions(extensions: tuple[str, ...] | list[str]) -> tuple[str, ...]:
    return tuple(sorted({normalize_extension(extension) for extension in extensions}))


def build_target_title(source_title: str, target_extension: str) -> str:
    return f"{Path(source_title).stem}{target_extension}"


def build_media_url(filename: str) -> str:
    media_base_url = getattr(settings, "THEORY_MEDIA_BASE_URL", "")
    if media_base_url:
        return f"{media_base_url.rstrip('/')}/{quote(filename, safe='')}"

    prefix = getattr(settings, "THEORY_MEDIA_STORAGE_PREFIX", "theory/questions").strip("/")
    media_url = settings.MEDIA_URL.rstrip("/")
    return f"/{media_url}/{prefix}/{quote(filename, safe='')}"


def build_video_conversion(
    *,
    media_directory: Path,
    source_title: str,
    question_ids: list[int],
    target_extension: str,
) -> VideoConversion | None:
    """A conversion to perform, or one already performed, or nothing.

    A missing source used to end the story. That reads as "the file is gone"
    and it is wrong in the one case that matters most: the catalog is reimported
    every few months, the spreadsheet only ever names the original `.wmv`, so
    every video question goes back to pointing at a source that was deleted
    after the last conversion - while the converted `.mp4` sits right next to
    where the source used to be.

    So the target is checked too. Source present is work to do; source gone but
    target present is work already done and only the rows need repointing;
    neither means the file really is missing.
    """

    source_path = media_directory / source_title
    target_title = build_target_title(source_title, target_extension)
    target_path = media_directory / target_title

    if not source_path.exists() and not target_path.exists():
        return None

    return VideoConversion(
        source_title=source_title,
        target_title=target_title,
        source_path=source_path,
        target_path=target_path,
        question_ids=tuple(question_ids),
    )
