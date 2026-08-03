"""The catalog is reimported every few months, and that used to break video.

The spreadsheet only ever names the original `.wmv`, so every reimport moves
each video question back to a source filename. If the source was deleted after
the previous conversion - which is the whole point of deleting it - the planner
used to call that a missing file and leave the question pointing at a video no
browser can play and no disk still holds.

These tests pin the three states a video can be in on rerun, and the one thing
that must never happen: ffmpeg being asked to read a file that is not there.
"""

from pathlib import Path

import pytest

from apps.theory.media_conversion import service as conversion_service
from apps.theory.media_conversion.files import (
    DEFAULT_SOURCE_EXTENSIONS,
    DEFAULT_TARGET_EXTENSION,
    build_video_conversion,
)
from apps.theory.media_conversion.service import (
    VideoConversionOptions,
    build_video_conversion_plan,
    convert_theory_question_videos,
)
from apps.theory.models import MediaType, Question

pytestmark = pytest.mark.django_db

SOURCE_TITLE = "pytanie-1.wmv"
TARGET_TITLE = "pytanie-1.mp4"


def _question(media_title: str) -> Question:
    return Question.objects.create(
        external_id=f"Q-{media_title}",
        text="Czy możesz kontynuować jazdę?",
        scope="basic",
        points=3,
        correct_answer="TAK",
        media_type=MediaType.VIDEO,
        media_title=media_title,
    )


def _options(**overrides) -> VideoConversionOptions:
    return VideoConversionOptions(
        ffmpeg_binary="ffmpeg",
        crf=28,
        preset="veryfast",
        **overrides,
    )


def _convert(media_directory: Path, options: VideoConversionOptions):
    return convert_theory_question_videos(
        media_directory=media_directory,
        source_extensions=DEFAULT_SOURCE_EXTENSIONS,
        target_extension=DEFAULT_TARGET_EXTENSION,
        options=options,
    )


def test_a_source_that_was_already_converted_is_repointed_without_ffmpeg(tmp_path, monkeypatch):
    """The reimport case: the mp4 is there, the wmv is not, and that is fine."""
    question = _question(SOURCE_TITLE)
    (tmp_path / TARGET_TITLE).write_bytes(b"converted")

    calls = []
    monkeypatch.setattr(
        conversion_service,
        "convert_video",
        lambda *args, **kwargs: calls.append(args),
    )

    summary = _convert(tmp_path, _options())

    assert calls == [], "ffmpeg was asked to read a source that does not exist"
    assert summary.missing_files == ()
    assert summary.converted_files == 0
    assert summary.skipped_existing_files == 1

    question.refresh_from_db()
    assert question.media_title == TARGET_TITLE
    assert question.media_url.endswith(TARGET_TITLE)


def test_a_source_with_no_conversion_yet_is_converted(tmp_path, monkeypatch):
    question = _question(SOURCE_TITLE)
    (tmp_path / SOURCE_TITLE).write_bytes(b"source")

    def fake_convert(source, target, **kwargs):
        target.write_bytes(b"converted")

    monkeypatch.setattr(conversion_service, "convert_video", fake_convert)

    summary = _convert(tmp_path, _options())

    assert summary.converted_files == 1
    assert (tmp_path / TARGET_TITLE).exists()
    question.refresh_from_db()
    assert question.media_title == TARGET_TITLE


def test_a_video_with_neither_source_nor_target_is_still_reported_missing(tmp_path):
    """Widening the planner must not make a genuinely absent file look fine."""
    _question(SOURCE_TITLE)

    plan = build_video_conversion_plan(
        media_directory=tmp_path,
        source_extensions=DEFAULT_SOURCE_EXTENSIONS,
        target_extension=DEFAULT_TARGET_EXTENSION,
    )

    assert plan.conversions == []
    assert plan.missing_files == [SOURCE_TITLE]


def test_deleting_the_source_leaves_a_rerun_able_state(tmp_path, monkeypatch):
    """Delete the wmv, reimport, rerun: the question must land on the mp4."""
    question = _question(SOURCE_TITLE)
    (tmp_path / SOURCE_TITLE).write_bytes(b"source")

    def fake_convert(source, target, **kwargs):
        target.write_bytes(b"converted")

    monkeypatch.setattr(conversion_service, "convert_video", fake_convert)

    first = _convert(tmp_path, _options(delete_source=True))
    assert first.deleted_source_files == 1
    assert not (tmp_path / SOURCE_TITLE).exists()

    # A reimport puts the spreadsheet's own filename back on the row.
    Question.objects.filter(pk=question.pk).update(media_title=SOURCE_TITLE)

    second = _convert(tmp_path, _options(delete_source=True))

    assert second.missing_files == ()
    assert second.converted_files == 0
    # Nothing was deleted the second time, because there was nothing to delete.
    assert second.deleted_source_files == 0

    question.refresh_from_db()
    assert question.media_title == TARGET_TITLE


def test_force_does_not_transcode_when_the_source_is_gone(tmp_path, monkeypatch):
    """`--force` means redo the work, not read a file that is not there."""
    _question(SOURCE_TITLE)
    (tmp_path / TARGET_TITLE).write_bytes(b"converted")

    calls = []
    monkeypatch.setattr(
        conversion_service,
        "convert_video",
        lambda *args, **kwargs: calls.append(args),
    )

    summary = _convert(tmp_path, _options(force=True))

    assert calls == []
    assert summary.converted_files == 0


def test_build_video_conversion_needs_one_of_the_two_files(tmp_path):
    kwargs = {
        "media_directory": tmp_path,
        "source_title": SOURCE_TITLE,
        "question_ids": [1],
        "target_extension": DEFAULT_TARGET_EXTENSION,
    }

    assert build_video_conversion(**kwargs) is None

    (tmp_path / TARGET_TITLE).write_bytes(b"converted")
    conversion = build_video_conversion(**kwargs)
    assert conversion is not None
    assert conversion.target_title == TARGET_TITLE
