"""The manifest declares the complete catalog, never a list of changes.

A client drops whatever it holds and the manifest no longer declares, which is why there is no tombstone list and why a withdrawal needs no mechanism of its own; the addresses are the phone-sized variants, so a question whose variant is unbuilt reports zero bytes and the download screen cannot offer it.
"""

from __future__ import annotations

import hashlib
import json

from apps.theory.constants import (
    BASIC_ANSWER_SECONDS,
    BASIC_READ_SECONDS,
    EXAM_SESSION_BLUEPRINT,
    EXAM_TOTAL_SECONDS,
    PASS_SCORE,
    SPECIALIST_TOTAL_SECONDS,
)
from apps.theory.content_hash import build_question_content_hash
from apps.theory.models import LicenseCategory, MediaType, Question, QuestionCatalogRelease


def _require_current_release() -> QuestionCatalogRelease:
    release = QuestionCatalogRelease.objects.current()
    if release is None:
        raise QuestionCatalogRelease.DoesNotExist("No published question catalog release exists.")
    return release


def _release_payload(release: QuestionCatalogRelease) -> dict:
    return {
        "version": release.version,
        "publishedAt": release.published_at.isoformat() if release.published_at else None,
        "sourceFileName": release.source_file_name,
    }


def build_catalog_manifest(*, license_category: str, access_expires_at) -> dict:
    release = _require_current_release()

    rows = list(
        Question.objects.filter(
            is_active=True,
            license_categories__code=license_category,
        )
        .order_by("external_id")
        .values(
            "external_id",
            "content_hash",
            "media_type",
            "mobile_media_url",
            "mobile_media_bytes",
        )
    )

    images = [row for row in rows if row["media_type"] == MediaType.IMAGE]
    videos = [row for row in rows if row["media_type"] == MediaType.VIDEO]

    return {
        "release": _release_payload(release),
        "licenseCategory": license_category,
        "layers": {
            "text": {
                "questionCount": len(rows),
                "bytes": release.text_bundle_bytes.get(license_category, 0),
            },
            "images": {
                "questionCount": len(images),
                "bytes": sum(row["mobile_media_bytes"] for row in images),
            },
            "videos": {
                "questionCount": len(videos),
                "bytes": sum(row["mobile_media_bytes"] for row in videos),
            },
        },
        "questions": [
            {
                "id": row["external_id"],
                "contentHash": row["content_hash"],
                "mediaUrl": row["mobile_media_url"],
                "mediaType": row["media_type"],
                "mediaBytes": row["mobile_media_bytes"],
            }
            for row in rows
        ],
        "exam": {
            "blueprint": [dict(entry) for entry in EXAM_SESSION_BLUEPRINT],
            "totalSeconds": EXAM_TOTAL_SECONDS,
            "basicReadSeconds": BASIC_READ_SECONDS,
            "basicAnswerSeconds": BASIC_ANSWER_SECONDS,
            "specialistTotalSeconds": SPECIALIST_TOTAL_SECONDS,
            "passScore": PASS_SCORE,
        },
        "accessExpiresAt": access_expires_at.isoformat() if access_expires_at else None,
    }


def build_manifest_etag(manifest: dict) -> str:
    """A validator over everything a client would have to act on.

    ``accessExpiresAt`` is excluded, differing per user, so it cannot force every device to re-download an unchanged catalog.
    """
    comparable = {key: value for key, value in manifest.items() if key != "accessExpiresAt"}
    encoded = json.dumps(comparable, sort_keys=True, ensure_ascii=False, separators=(",", ":"))
    return f'"{hashlib.sha256(encoded.encode("utf-8")).hexdigest()[:32]}"'


def build_catalog_bundle(*, license_category: str) -> dict:
    """Everything a device needs to run the catalog without a network.

    The correct answer travels with the question, offline feedback being impossible otherwise, and this holds for the practice exam only.
    """
    release = _require_current_release()

    questions = (
        Question.objects.filter(is_active=True, license_categories__code=license_category)
        .order_by("external_id")
        .prefetch_related("options")
    )

    return {
        "release": _release_payload(release),
        "licenseCategory": license_category,
        "questions": [
            {
                "id": question.external_id,
                "contentHash": question.content_hash,
                "scope": question.scope,
                "points": question.points,
                "category": question.category,
                "text": question.text,
                "correctAnswer": question.correct_answer,
                "explanation": question.explanation,
                "mediaType": question.media_type,
                "mediaUrl": question.mobile_media_url,
                "mediaBytes": question.mobile_media_bytes,
                "options": [
                    {"key": option.key, "label": option.label, "order": option.order}
                    for option in question.options.all()
                ],
            }
            for question in questions
        ],
    }


def measure_text_bundle_bytes() -> dict[str, int]:
    """Serialised size of the text bundle for every licence category.

    Measured rather than estimated, the download screen promising megabytes, and stored on the release rather than serialised on every manifest call.
    """
    sizes = {}
    for code in LicenseCategory.objects.values_list("code", flat=True):
        payload = json.dumps(
            build_catalog_bundle(license_category=code),
            ensure_ascii=False,
            separators=(",", ":"),
        )
        sizes[code] = len(payload.encode("utf-8"))
    return sizes


def refresh_release_metadata() -> tuple[int, dict[str, int]]:
    """Bring hashes and sizes up to what clients would actually download.

    Runs last, after the media sync, the video conversion and the mobile variants, because each of them rewrites ``media_url`` and a hash computed earlier describes content nobody will be served.
    """
    # Checked before any writing, so a run against an environment with no
    # published release leaves nothing behind when it fails.
    release = _require_current_release()

    changed = 0
    questions = Question.objects.filter(is_active=True).prefetch_related("options")
    for question in questions:
        content_hash = build_question_content_hash(
            text=question.text,
            correct_answer=question.correct_answer,
            explanation=question.explanation,
            points=question.points,
            scope=question.scope,
            category=question.category,
            # The variant address, because that is what the client is handed:
            # hashing the original leaves the hash still when a rebuild moves it.
            media_url=question.mobile_media_url,
            options=[
                {"key": option.key, "label": option.label, "order": option.order}
                for option in question.options.all()
            ],
        )
        if question.content_hash != content_hash:
            question.content_hash = content_hash
            question.save(update_fields=["content_hash"])
            changed += 1

    release.text_bundle_bytes = measure_text_bundle_bytes()
    release.save(update_fields=["text_bundle_bytes"])
    return changed, release.text_bundle_bytes
