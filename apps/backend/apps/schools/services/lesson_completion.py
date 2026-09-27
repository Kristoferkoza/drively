import logging

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.users.models import UserNotificationType

from ..models import DrivingLessonStatus
from ..models.choices import LessonDocumentationReminderLevel
from .course_closure import assert_enrollment_open
from .lesson_conflicts import build_lesson_time_label
from .lesson_documentation import (
    ensure_lesson_completion_documentation,
)
from .lesson_documentation_reminders import send_documentation_reminder
from .lesson_mutations import _get_school_lesson_for_update
from .lessons import (
    can_complete_driving_lesson,
    can_mark_driving_lesson_no_show,
    create_lesson_notification,
)

logger = logging.getLogger(__name__)


@transaction.atomic
def complete_school_driving_lesson(
    *,
    membership,
    lesson_uuid,
    completed_by,
    completion_note,
):
    lesson = _get_school_lesson_for_update(membership, lesson_uuid)
    assert_enrollment_open(lesson.enrollment)
    if not can_complete_driving_lesson(membership, lesson):
        raise PermissionDenied(
            "Nie masz uprawnień do oznaczenia tej lekcji jako zakończonej.",
            code="completion_forbidden",
        )

    if lesson.status == DrivingLessonStatus.NO_SHOW:
        raise ValidationError(
            "Nieobecności nie można oznaczyć jako zakończonej.", code="absence_cannot_complete"
        )

    if lesson.status != DrivingLessonStatus.SCHEDULED:
        raise ValidationError(
            "Można zakończyć tylko zaplanowaną lekcję.", code="lesson_not_scheduled"
        )

    # An outcome cannot precede the lesson: scheduling already refuses a past
    # start, and without the same wall here tomorrow's lesson closes today.
    if lesson.starts_at > timezone.now():
        raise ValidationError(
            "Można zakończyć tylko lekcję, która się już zaczęła.", code="lesson_not_started"
        )

    try:
        lesson.complete(
            completed_by=completed_by,
            completion_note=completion_note,
        )
        official_entry, _teaching_note = ensure_lesson_completion_documentation(
            lesson=lesson, created_by=completed_by
        )
    except DjangoValidationError as exc:
        raise ValidationError(exc.messages, code="model_validation") from exc

    # Nudge is best-effort: a notification failure must never roll back the completed lesson.
    try:
        send_documentation_reminder(
            entry=official_entry,
            level=LessonDocumentationReminderLevel.INSTRUCTOR_NUDGE,
        )
    except Exception:
        logger.exception("Failed to send lesson documentation completion nudge")
    create_lesson_notification(
        lesson,
        UserNotificationType.SYSTEM,
        "Jazda zakończona",
        (
            f"Twoja jazda w {lesson.school.name} "
            f"z dnia {build_lesson_time_label(lesson)} została oznaczona jako zakończona."
        ),
    )
    return lesson


@transaction.atomic
def mark_school_driving_lesson_no_show(*, membership, lesson_uuid, marked_by, note):
    lesson = _get_school_lesson_for_update(membership, lesson_uuid)
    assert_enrollment_open(lesson.enrollment)
    if not can_mark_driving_lesson_no_show(membership, lesson):
        raise PermissionDenied(
            "Nie masz uprawnień do oznaczenia nieobecności.", code="no_show_forbidden"
        )

    if lesson.status != DrivingLessonStatus.SCHEDULED:
        raise ValidationError(
            "Nieobecność można oznaczyć tylko dla zaplanowanej lekcji.", code="lesson_not_scheduled"
        )

    # see the matching check in `complete_school_driving_lesson`.
    if lesson.starts_at > timezone.now():
        raise ValidationError(
            "Nieobecność można oznaczyć tylko dla lekcji, która się już zaczęła.",
            code="lesson_not_started",
        )

    lesson.mark_no_show(
        marked_by=marked_by,
        note=note,
    )
    create_lesson_notification(
        lesson,
        UserNotificationType.SYSTEM,
        "Oznaczono nieobecność na jeździe",
        (
            f"Szkoła {lesson.school.name} oznaczyła nieobecność na jeździe "
            f"zaplanowanej na {build_lesson_time_label(lesson)}."
        ),
    )
    return lesson
