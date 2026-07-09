from __future__ import annotations

from collections.abc import Iterable
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from apps.theory.media_conversion.service import VideoConversionSummary


def build_missing_files_report(missing_files: Iterable[str], *, limit: int = 30) -> list[str]:
    filenames = list(missing_files)
    if not filenames:
        return []

    lines = ["Missing source video files referenced by questions:"]
    lines.extend(f"- {filename}" for filename in filenames[:limit])

    remaining = len(filenames) - limit
    if remaining > 0:
        lines.append(f"... and {remaining} more files.")

    return lines


def build_conversion_summary_message(summary: VideoConversionSummary) -> str:
    return (
        "Converted theory question videos. "
        f"planned files: {summary.planned_files}, "
        f"converted files: {summary.converted_files}, "
        f"skipped existing files: {summary.skipped_existing_files}, "
        f"updated questions: {summary.updated_questions}, "
        f"deleted source files: {summary.deleted_source_files}."
    )
