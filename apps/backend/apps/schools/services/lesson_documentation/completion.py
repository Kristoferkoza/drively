from django.utils import timezone
from rest_framework.exceptions import ValidationError

from ...models import (
    LessonOfficialEntry,
    LessonOfficialEntryStatus,
    LessonTeachingNote,
    LessonTeachingNoteVisibility,
    find_active_enrollment_for_balance,
)
from .audit import is_lesson_documentation_destroyed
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

    Refuses once the card has been destroyed under the retention rules. The
    lesson survives destruction, so this ``get_or_create`` would otherwise
    rebuild the entry from it - any read of the export payload would silently
    undo a legally mandated destruction, and the rebuilt entry would carry a
    fresh timestamp that makes the retention job count its hours a second time.

    QA-DATA-007: a package-hour lesson (``driving_hour_balance_id`` set, no
    ``enrollment_id``) is matched to whichever enrollment was open in the same
    category and school at lesson time, the same lookup `complete()` uses to
    credit `practice_done`. Resolved here rather than pushed onto the seven
    call sites of this function, none of which has the match already in hand.
    """

    if is_lesson_documentation_destroyed(lesson):
        raise ValidationError(
            "Karta zajęć tej lekcji została zniszczona po okresie retencji "
            "i nie może zostać odtworzona."
        )

    student_name = _get_student_snapshot(lesson)
    local_start = timezone.localtime(lesson.starts_at)
    if lesson.enrollment_id:
        enrollment = lesson.enrollment
    elif lesson.driving_hour_balance_id:
        enrollment = find_active_enrollment_for_balance(
            lesson.driving_hour_balance, at=lesson.starts_at
        )
    else:
        enrollment = None

    official_entry, _created = LessonOfficialEntry.objects.get_or_create(
        lesson=lesson,
        defaults={
            "school": lesson.school,
            "enrollment": enrollment,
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
            "enrollment": enrollment,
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
