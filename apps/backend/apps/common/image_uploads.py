from __future__ import annotations

import contextlib
import secrets
import warnings
from dataclasses import dataclass
from functools import partial
from io import BytesIO
from pathlib import PurePosixPath
from urllib.parse import unquote, urlparse

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.db import transaction
from django.http.request import validate_host
from PIL import Image, ImageOps, UnidentifiedImageError
from rest_framework import serializers

ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP"}
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/png", "image/webp"}
DEFAULT_WEBP_QUALITY = 85


@dataclass(frozen=True)
class ImageUploadSpec:
    folder: str
    width: int
    height: int
    max_file_size: int
    max_source_pixels: int


PROFILE_AVATAR_UPLOAD = ImageUploadSpec(
    folder="profile-avatars",
    width=512,
    height=512,
    max_file_size=750 * 1024,
    max_source_pixels=12_000_000,
)
SCHOOL_LOGO_UPLOAD = ImageUploadSpec(
    folder="school-logos",
    width=512,
    height=512,
    max_file_size=750 * 1024,
    max_source_pixels=12_000_000,
)
SCHOOL_COVER_UPLOAD = ImageUploadSpec(
    folder="school-cover-images",
    width=1280,
    height=720,
    max_file_size=1536 * 1024,
    max_source_pixels=16_000_000,
)


# Room for the multipart boundary and part headers around the file itself.
MULTIPART_OVERHEAD_BYTES = 64 * 1024


def validate_content_length(request, limit: int) -> None:
    """Refuse an oversized upload from the header, before the body is parsed to a temporary file."""

    raw_length = request.META.get("CONTENT_LENGTH")
    if not raw_length:
        return
    try:
        content_length = int(raw_length)
    except (TypeError, ValueError):
        return
    if content_length > limit:
        raise serializers.ValidationError(
            {"image": f"Plik jest za duży. Maksymalny rozmiar to {format_bytes(limit)}."},
            code="image_too_large",
        )


def normalize_uploaded_image(uploaded_file, spec: ImageUploadSpec) -> ContentFile:
    if not uploaded_file:
        raise serializers.ValidationError({"image": "Wybierz plik obrazu."}, code="image_required")

    if uploaded_file.size > spec.max_file_size:
        raise serializers.ValidationError(
            {
                "image": (
                    "Plik jest za duży. Maksymalny rozmiar po przycięciu "
                    f"to {format_bytes(spec.max_file_size)}."
                )
            },
            code="image_too_large",
        )

    content_type = (getattr(uploaded_file, "content_type", "") or "").lower()
    if content_type not in ALLOWED_CONTENT_TYPES:
        raise serializers.ValidationError(
            {"image": "Dozwolone formaty zdjęć to JPG, PNG i WebP."},
            code="image_format_unsupported",
        )

    try:
        with contextlib.suppress(AttributeError, OSError):
            uploaded_file.seek(0)

        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(uploaded_file) as image:
                if image.format not in ALLOWED_IMAGE_FORMATS:
                    raise serializers.ValidationError(
                        {"image": "Dozwolone formaty zdjęć to JPG, PNG i WebP."},
                        code="image_format_unsupported",
                    )
                if image.width * image.height > spec.max_source_pixels:
                    raise serializers.ValidationError(
                        {"image": "Obraz ma zbyt dużą rozdzielczość źródłową."},
                        code="image_resolution_too_large",
                    )
                image.load()
                normalized = ImageOps.exif_transpose(image).convert("RGB")
    except Image.DecompressionBombWarning as exc:
        raise serializers.ValidationError(
            {"image": "Obraz ma zbyt dużą rozdzielczość źródłową."},
            code="image_resolution_too_large",
        ) from exc
    except Image.DecompressionBombError as exc:
        raise serializers.ValidationError(
            {"image": "Obraz ma zbyt dużą rozdzielczość źródłową."},
            code="image_resolution_too_large",
        ) from exc
    except UnidentifiedImageError as exc:
        raise serializers.ValidationError(
            {"image": "Nie udało się odczytać pliku obrazu."}, code="image_unreadable"
        ) from exc
    except (OSError, ValueError) as exc:
        raise serializers.ValidationError(
            {"image": "Plik obrazu jest uszkodzony albo nieobsługiwany."}, code="image_corrupted"
        ) from exc

    normalized = ImageOps.fit(
        normalized,
        (spec.width, spec.height),
        method=Image.Resampling.LANCZOS,
        centering=(0.5, 0.5),
    )
    output = BytesIO()
    try:
        normalized.save(output, format="WEBP", quality=DEFAULT_WEBP_QUALITY, method=6)
    except (OSError, ValueError) as exc:
        raise serializers.ValidationError(
            {"image": "Nie udało się przygotować obrazu do zapisu."}, code="image_prepare_failed"
        ) from exc

    output_bytes = output.getvalue()
    if len(output_bytes) > spec.max_file_size:
        raise serializers.ValidationError(
            {
                "image": (
                    "Nie udało się zoptymalizować obrazu do wymaganego rozmiaru. "
                    "Wybierz prostszy albo mniejszy plik."
                )
            },
            code="image_optimisation_failed",
        )
    return ContentFile(output_bytes)


def save_uploaded_image(request, *, owner_uuid, spec: ImageUploadSpec) -> str:
    """Store the request's `image` normalised to `spec` and answer its public URL."""
    validate_content_length(request, spec.max_file_size + MULTIPART_OVERHEAD_BYTES)
    content = normalize_uploaded_image(request.FILES.get("image"), spec)
    token = secrets.token_urlsafe(12)
    storage_path = str(
        PurePosixPath(spec.folder) / str(owner_uuid) / f"{token}-{spec.width}x{spec.height}.webp"
    )
    saved_path = default_storage.save(storage_path, content)
    return build_public_media_url(request, saved_path)


def replace_owned_image(
    owner, field: str, url: str, *, spec: ImageUploadSpec, extra_update_fields=()
) -> None:
    """Point `owner.<field>` at `url` (empty to remove it) and delete the file it named before."""
    previous_url = getattr(owner, field)
    setattr(owner, field, url)
    owner.save(update_fields=[field, *extra_update_fields])
    delete_owned_media_url(previous_url, allowed_folder=spec.folder, owner_uuid=owner.uuid)


def delete_owned_media_url(value: str, *, allowed_folder: str, owner_uuid) -> None:
    storage_path = get_owned_storage_path(
        value, allowed_folder=allowed_folder, owner_uuid=owner_uuid
    )
    if storage_path:
        # The row may still roll back to this URL, so the file goes only once it commits.
        transaction.on_commit(partial(_delete_stored_file, storage_path))


def _delete_stored_file(storage_path: str) -> None:
    if default_storage.exists(storage_path):
        default_storage.delete(storage_path)


def get_owned_storage_path(value: str, *, allowed_folder: str, owner_uuid) -> str | None:
    # Only the exact URL our storage gives this owner's file names something we may delete:
    # an avatar from a sign-in provider can carry the same folder name in its path.
    if not value:
        return None

    parsed = urlparse(value)
    file_name = PurePosixPath(unquote(parsed.path)).name
    if file_name in {"", ".", ".."}:
        return None

    storage_path = f"{allowed_folder.strip('/')}/{owner_uuid}/{file_name}"
    expected = urlparse(default_storage.url(storage_path))
    if unquote(parsed.path) != unquote(expected.path):
        return None
    if expected.netloc:
        return storage_path if parsed.netloc == expected.netloc else None
    # Local storage answers a relative URL, which the upload made absolute with the API's host.
    if parsed.netloc and not validate_host(parsed.hostname or "", settings.ALLOWED_HOSTS):
        return None
    return storage_path


def build_public_media_url(request, storage_path: str) -> str:
    url = default_storage.url(storage_path)
    if url.startswith(("http://", "https://")):
        return url
    return request.build_absolute_uri(url)


def format_bytes(value: int) -> str:
    if value >= 1024 * 1024:
        amount = value / (1024 * 1024)
        return f"{amount:.1f} MB".replace(".0", "")
    return f"{value // 1024} KB"
