from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.common.models import fit_to_column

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

    Refuses once the card has been destroyed, because the lesson survives and this would otherwise rebuild the entry and undo a mandated destruction; a package-hour lesson is matched to the enrolment open at the time, here rather than at seven call sites.
    """

    if is_lesson_documentation_destroyed(lesson):
        raise ValidationError(
            "Karta zajęć tej lekcji została zniszczona po okresie retencji "
            "i nie może zostać odtworzona.",
            code="documentation_destroyed",
        )

    student_name = fit_to_column(
        LessonOfficialEntry, "student_name_snapshot", _get_student_snapshot(lesson)
    )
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
            "instructor_name_snapshot": fit_to_column(
                LessonOfficialEntry, "instructor_name_snapshot", _get_instructor_name(lesson)
            ),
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
