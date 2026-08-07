from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

from django.db import transaction

from apps.theory.media_conversion.ffmpeg import convert_video
from apps.theory.media_conversion.files import (
    MP4_MIME_TYPE,
    VideoConversion,
    build_video_conversion,
)
from apps.theory.media_urls import build_question_media_url
from apps.theory.models import MediaType, Question


@dataclass(frozen=True)
class VideoConversionOptions:
    ffmpeg_binary: str
    crf: int
    preset: str
    force: bool = False
    delete_source: bool = False
    dry_run: bool = False


@dataclass(frozen=True)
class VideoConversionPlan:
    conversions: list[VideoConversion]
    missing_files: list[str]


@dataclass(frozen=True)
class VideoConversionSummary:
    planned_files: int
    converted_files: int
    skipped_existing_files: int
    updated_questions: int
    deleted_source_files: int
    missing_files: tuple[str, ...]
    dry_run: bool


def build_video_conversion_plan(
    *,
    media_directory: Path,
    source_extensions: tuple[str, ...],
    target_extension: str,
) -> VideoConversionPlan:
    questions_by_source_title: dict[str, list[int]] = {}

    for question in Question.objects.exclude(media_title="").only("id", "media_title"):
        source_title = question.media_title.strip()
        if Path(source_title).suffix.lower() not in source_extensions:
            continue
        questions_by_source_title.setdefault(source_title, []).append(question.id)

    conversions = []
    missing_files = []

    for source_title, question_ids in sorted(questions_by_source_title.items()):
        conversion = build_video_conversion(
            media_directory=media_directory,
            source_title=source_title,
            question_ids=question_ids,
            target_extension=target_extension,
        )
        if conversion is None:
            missing_files.append(source_title)
            continue
        conversions.append(conversion)

    return VideoConversionPlan(conversions=conversions, missing_files=missing_files)


def convert_theory_question_videos(
    *,
    media_directory: Path,
    source_extensions: tuple[str, ...],
    target_extension: str,
    options: VideoConversionOptions,
) -> VideoConversionSummary:
    plan = build_video_conversion_plan(
        media_directory=media_directory,
        source_extensions=source_extensions,
        target_extension=target_extension,
    )

    converted = 0
    skipped_existing = 0
    updated_questions = 0
    deleted_sources = 0

    for conversion in plan.conversions:
        # Nothing to transcode when the target is already there, and nothing to
        # transcode from when the source is gone. The second case is not a
        # failure: it is a reimported catalog pointing at a `.wmv` that was
        # deleted after it had already been converted, and all such a question
        # needs is its row moved back to the `.mp4`.
        already_converted = conversion.target_path.exists()
        can_convert = conversion.source_path.exists()

        if already_converted and not (options.force and can_convert):
            skipped_existing += 1
        elif can_convert:
            if not options.dry_run:
                convert_video(
                    conversion.source_path,
                    conversion.target_path,
                    ffmpeg_binary=options.ffmpeg_binary,
                    crf=options.crf,
                    preset=options.preset,
                )
            converted += 1

        if options.dry_run:
            updated_questions += len(conversion.question_ids)
            continue

        updated_questions += update_questions(conversion)

        if options.delete_source and can_convert:
            conversion.source_path.unlink(missing_ok=True)
            deleted_sources += 1

    return VideoConversionSummary(
        planned_files=len(plan.conversions),
        converted_files=converted,
        skipped_existing_files=skipped_existing,
        updated_questions=updated_questions,
        deleted_source_files=deleted_sources,
        missing_files=tuple(plan.missing_files),
        dry_run=options.dry_run,
    )


def update_questions(conversion: VideoConversion) -> int:
    media_url = build_question_media_url(conversion.target_title)

    with transaction.atomic():
        return Question.objects.filter(id__in=conversion.question_ids).update(
            media_type=MediaType.VIDEO,
            media_url=media_url,
            media_mime_type=MP4_MIME_TYPE,
            media_title=conversion.target_title,
        )
