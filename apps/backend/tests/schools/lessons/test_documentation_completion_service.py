import pytest

from apps.schools.models import (
    LessonOfficialEntry,
    LessonOfficialEntryStatus,
    LessonTeachingNote,
    LessonTeachingNoteVisibility,
)
from apps.schools.services.lesson_documentation import ensure_lesson_completion_documentation
from tests.helpers.schools import create_lesson_fixture

pytestmark = pytest.mark.django_db

# DB tests for the lesson documentation foundation.
# ensure_lesson_completion_documentation is called by EVERY mutation (edit,
# signatures, lock, correction), yet its own behavior (idempotency, backfill of the
# legacy note, default STAFF_ONLY visibility) had no dedicated test outside the API
# path. Complements the existing test_lesson_documentation_api suite.


def test_ensure_creates_official_entry_and_staff_only_teaching_note():
    _student, instructor_user, _school, _enrollment, _instructor, lesson = create_lesson_fixture()

    official_entry, teaching_note = ensure_lesson_completion_documentation(
        lesson=lesson, created_by=instructor_user
    )

    expected_minutes = max(1, int((lesson.ends_at - lesson.starts_at).total_seconds() // 60))

    assert official_entry.status == LessonOfficialEntryStatus.COMPLETED
    assert official_entry.category_snapshot == lesson.category.code
    assert official_entry.duration_minutes == expected_minutes
    assert official_entry.started_at == lesson.starts_at
    assert official_entry.ended_at == lesson.ends_at
    assert official_entry.practice_units == lesson.practice_units
    assert "Lena" in official_entry.student_name_snapshot
    assert "Adam" in official_entry.instructor_name_snapshot

    # The teaching note must not be visible to the student by default.
    assert teaching_note.visibility == LessonTeachingNoteVisibility.STAFF_ONLY


def test_ensure_is_idempotent_and_does_not_duplicate_records():
    _student, instructor_user, _school, _enrollment, _instructor, lesson = create_lesson_fixture()

    first_entry, first_note = ensure_lesson_completion_documentation(
        lesson=lesson, created_by=instructor_user
    )
    second_entry, second_note = ensure_lesson_completion_documentation(
        lesson=lesson, created_by=instructor_user
    )

    assert first_entry.pk == second_entry.pk
    assert first_note.pk == second_note.pk
    assert LessonOfficialEntry.objects.filter(lesson=lesson).count() == 1
    assert LessonTeachingNote.objects.filter(lesson=lesson).count() == 1


def test_ensure_backfills_legacy_completion_note_on_existing_note():
    _student, instructor_user, _school, _enrollment, _instructor, lesson = create_lesson_fixture()

    # First call: the lesson does not have a completion note yet.
    _entry, note = ensure_lesson_completion_documentation(lesson=lesson, created_by=instructor_user)
    assert not note.legacy_completion_note

    # A completion note added after the documentation was created should be
    # carried over into the existing teaching note.
    lesson.completion_note = "Parkowanie równoległe do powtórzenia."
    lesson.save(update_fields=["completion_note", "updated_at"])

    _entry_again, _note_again = ensure_lesson_completion_documentation(
        lesson=lesson, created_by=instructor_user
    )

    note.refresh_from_db()
    assert note.legacy_completion_note == "Parkowanie równoległe do powtórzenia."
