from django.utils import timezone

from ...models import (
    LessonOfficialEntry,
    LessonOfficialEntryStatus,
    LessonTeachingNote,
    LessonTeachingNoteVisibility,
)
from .extractors import (
    _get_duration_minutes,
    _get_instructor_name,
    _get_instructor_record_number,
    _get_student_snapshot,
    _get_vehicle_registration,
)


def ensure_lesson_completion_documentation(*, lesson, created_by=None):
    """Create the first structured documentation records for a completed lesson.

    The current lesson completion endpoint still accepts a single free-text note.
    Until the dedicated documentation UI lands, the note is copied into an
    internal teaching note with STAFF_ONLY visibility so it is not accidentally
    exposed as an official student-facing record.
    """

    student_name = _get_student_snapshot(lesson)
    local_start = timezone.localtime(lesson.starts_at)

    official_entry, _created = LessonOfficialEntry.objects.get_or_create(
        lesson=lesson,
        defaults={
            "school": lesson.school,
            "enrollment": lesson.enrollment if lesson.enrollment_id else None,
            "student_name_snapshot": student_name,
            "category_snapshot": lesson.category.code,
            "vehicle_registration_snapshot": _get_vehicle_registration(lesson),
            "instructor_name_snapshot": _get_instructor_name(lesson),
            "instructor_record_number_snapshot": _get_instructor_record_number(lesson),
            "lesson_date": local_start.date(),
            "started_at": lesson.starts_at,
            "ended_at": lesson.ends_at,
            "duration_minutes": _get_duration_minutes(lesson),
            "practice_units": lesson.practice_units,
            "official_topic": lesson.get_topic_display(),
            "status": LessonOfficialEntryStatus.COMPLETED,
            "created_by": created_by,
            "updated_by": created_by,
        },
    )

    teaching_note, note_created = LessonTeachingNote.objects.get_or_create(
        lesson=lesson,
        defaults={
            "school": lesson.school,
            "enrollment": lesson.enrollment if lesson.enrollment_id else None,
            "visibility": LessonTeachingNoteVisibility.STAFF_ONLY,
            "program_topic": lesson.get_topic_display(),
            "legacy_completion_note": lesson.completion_note,
            "created_by": created_by,
            "updated_by": created_by,
        },
    )
    if not note_created and lesson.completion_note and not teaching_note.legacy_completion_note:
        teaching_note.legacy_completion_note = lesson.completion_note
        teaching_note.updated_by = created_by
        teaching_note.save(update_fields=["legacy_completion_note", "updated_by", "updated_at"])

    return official_entry, teaching_note
