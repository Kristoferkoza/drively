"""Smaller copies of question media, sized for a phone that keeps them offline.

Nobody downloads the 3.3 GB of originals category B ships, and these settings take it to roughly 550 MB with Pillow and ffmpeg, both already in the image; the quality is not pushed lower because a road sign has to stay legible and a variant nobody can read is worse than one nobody downloads.
"""

from __future__ import annotations

import hashlib
import subprocess
from pathlib import Path

from PIL import Image, ImageOps

from apps.theory.media_conversion.ffmpeg import FFmpegConversionError

IMAGE_MAX_EDGE = 1080
IMAGE_QUALITY = 80
IMAGE_EXTENSION = ".webp"

VIDEO_MAX_HEIGHT = 480
VIDEO_CRF = 30
VIDEO_EXTENSION = ".mp4"

MOBILE_SUFFIX = "-mobile"

CONTENT_HASH_LENGTH = 8
HASH_CHUNK_BYTES = 1024 * 1024

IMAGE_MIME_TYPE = "image/webp"
VIDEO_MIME_TYPE = "video/mp4"


def build_mobile_variant_title(media_title: str, *, media_type: str) -> str:
    """The name a variant is built under, before its content is known."""
    extension = IMAGE_EXTENSION if media_type == "image" else VIDEO_EXTENSION
    return f"{Path(media_title).stem}{MOBILE_SUFFIX}{extension}"


def content_hash(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(HASH_CHUNK_BYTES), b""):
            digest.update(chunk)
    return digest.hexdigest()[:CONTENT_HASH_LENGTH]


def name_variant_by_content(path: Path) -> Path:
    """Rename a freshly built variant so its name carries its content.

    A phone decides what to download by name, so without the hash a rebuilt variant never reaches a device holding the old one; eight hex characters, a cache key rather than a signature.
    """
    final_path = path.with_name(f"{path.stem}-{content_hash(path)}{path.suffix}")
    if final_path != path:
        final_path.unlink(missing_ok=True)
        path.replace(final_path)
    return final_path


def build_image_variant(source_path: Path, target_path: Path) -> None:
    target_path.parent.mkdir(parents=True, exist_ok=True)
    temporary_path = target_path.with_name(f"{target_path.stem}.tmp{target_path.suffix}")
    temporary_path.unlink(missing_ok=True)

    with Image.open(source_path) as image:
        # Honour EXIF orientation before resizing: today's catalog carries no
        # rotation flag, but a road scene served sideways is a defect nobody
        # reports as a bug.
        resized = ImageOps.exif_transpose(image)
        # thumbnail keeps the aspect ratio and never upscales, so a picture that
        # is already small is re-encoded rather than stretched.
        resized.thumbnail((IMAGE_MAX_EDGE, IMAGE_MAX_EDGE))
        resized.convert("RGB").save(temporary_path, format="WEBP", quality=IMAGE_QUALITY)

    temporary_path.replace(target_path)


def build_video_variant(source_path: Path, target_path: Path, *, ffmpeg_binary: str) -> None:
    target_path.parent.mkdir(parents=True, exist_ok=True)
    temporary_path = target_path.with_name(f"{target_path.stem}.tmp{target_path.suffix}")
    temporary_path.unlink(missing_ok=True)

    command = [
        ffmpeg_binary,
        "-hide_banner",
        "-loglevel",
        "error",
        # Without this ffmpeg consumes the caller's stdin, which silently eats
        # the rest of a script feeding it a list of files.
        "-nostdin",
        "-y",
        "-i",
        str(source_path),
        # The catalog clips have no audio stream; asking for one would only add
        # an empty AAC track.
        "-an",
        "-vf",
        f"scale=-2:{VIDEO_MAX_HEIGHT}",
        "-c:v",
        "libx264",
        "-preset",
        "slow",
        "-crf",
        str(VIDEO_CRF),
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        str(temporary_path),
    ]

    try:
        # An argv list with no shell; the binary comes from settings.
        subprocess.run(command, check=True, capture_output=True, text=True)  # noqa: S603
    except subprocess.CalledProcessError as exc:
        temporary_path.unlink(missing_ok=True)
        msg = (
            f"Failed to build the mobile variant of {source_path.name}: {exc.stderr or exc.stdout}"
        )
        raise FFmpegConversionError(msg) from exc

    temporary_path.replace(target_path)
