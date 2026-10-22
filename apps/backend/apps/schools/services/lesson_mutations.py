import logging

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.users.models import UserNotificationType

from ..models import (
    DrivingLesson,
    DrivingLessonStatus,
    LessonDocumentationAuditAction,
    LessonDocumentationReminderLevel,
)
from ..permissions import has_school_permission
from ..selectors.object_scope import visible_to
from .course_closure import assert_enrollment_open
from .lesson_conflicts import build_lesson_time_label
from .lesson_documentation import (
    ensure_lesson_completion_documentation,
    record_lesson_documentation_audit_event,
)
from .lesson_documentation_reminders import send_documentation_reminder
from .lesson_scheduling import resolve_scheduled_lesson_payload
from .lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES
from .lessons import (
    create_lesson_notification,
    notify_lesson_proposed,
    notify_student_lesson_rescheduled,
    update_enrollment_next_lesson,
    validate_lesson_proposal_start,
)

logger = logging.getLogger(__name__)


def _get_school_lesson_for_update(membership, lesson_uuid):
    """The lesson this membership may change, or 404.

    Scoped, not merely school-filtered, because every mutation reaches a lesson by a uuid the caller supplies; 404 rather than 403, so a row outside the scope does not confirm it exists.
    """
    lessons = visible_to(
        DrivingLesson.objects.select_for_update(of=("self",)).select_related(
            "category",
            "enrollment",
            "enrollment__user",
            "school",
        ),
        membership,
        owner_field="instructor",
    )
    return get_object_or_404(lessons, school=membership.school, uuid=lesson_uuid)


@transaction.atomic
def create_school_driving_lesson(*, membership, data):
    # The office may see who blocks a slot and book across branches, because a lesson belongs
    # where it is driven; extending another branch instructor's week is not allowed.
    payload = resolve_scheduled_lesson_payload(
        membership.school, data, staff_viewer=membership, include_conflict_details=True
    )
    # a closed course already has its register entry written; a
    # lesson added afterwards would make that entry wrong.
    assert_enrollment_open(payload.get("enrollment"))
    requires_confirmation = data.get("requiresStudentConfirmation", False)
    if requires_confirmation:
        validate_lesson_proposal_start(payload["starts_at"])
        payload["status"] = DrivingLessonStatus.PROPOSED

    lesson = DrivingLesson.objects.create(**payload)
    if lesson.status == DrivingLessonStatus.SCHEDULED:
        update_enrollment_next_lesson(lesson.enrollment)
        create_lesson_notification(
            lesson,
            UserNotificationType.LESSON_CONFIRMED,
            "Zaplanowano jazdę",
            (
                f"Twoja jazda w {lesson.school.name} została zaplanowana "
                f"na {build_lesson_time_label(lesson)}."
            ),
        )
    else:
        notify_lesson_proposed(lesson)
    return lesson


@transaction.atomic
def record_backdated_school_driving_lesson(*, membership, data, recorded_by, completion_note=""):
    """Record a driving lesson that already happened but was never scheduled.

    Created and completed in one transaction, so it never sits in the settlement queue, which is for lessons the school forgot to close rather than a second click.
    """
    if not has_school_permission(membership, "canManageLessons"):
        raise PermissionDenied(
            "Nie masz uprawnień do zapisania jazdy, która już się odbyła.",
            code="backdated_lesson_forbidden",
        )

    payload = resolve_scheduled_lesson_payload(
        membership.school, data, staff_viewer=membership, allow_backdated=True
    )
    # `allow_backdated` removes the future-only bound rather than inverting
    # it, so this is the only place left refusing a future start here: without
    # it the endpoint would complete a drive that has not happened.
    if payload["starts_at"] > timezone.now():
        raise ValidationError(
            {"startsAt": "Wpis wsteczny dotyczy jazdy, która już się odbyła."},
            code="backdated_lesson_in_future",
        )
    # a closed course's register entry is already written; a
    # backdated lesson added afterwards would make that entry wrong twice over.
    assert_enrollment_open(payload.get("enrollment"))
    enrollment = payload.get("enrollment")
    if (
        enrollment is not None
        and timezone.localtime(payload["starts_at"]).date() < enrollment.started_at
    ):
        raise ValidationError(
            {"startsAt": "Jazda nie może być wcześniejsza niż data rozpoczęcia kursu."},
            code="backdated_lesson_before_course_start",
        )

    lesson = DrivingLesson.objects.create(
        **payload,
        scheduled_backdated_at=timezone.now(),
        scheduled_backdated_by=recorded_by,
    )
    record_lesson_documentation_audit_event(
        action=LessonDocumentationAuditAction.LESSON_SCHEDULED_BACKDATED,
        membership=membership,
        lesson=lesson,
        actor=recorded_by,
        metadata={"startsAt": lesson.starts_at.isoformat()},
    )

    try:
        lesson.complete(completed_by=recorded_by, completion_note=completion_note)
        official_entry, _teaching_note = ensure_lesson_completion_documentation(
            lesson=lesson, created_by=recorded_by
        )
    except DjangoValidationError as exc:
        raise ValidationError(exc.messages, code="model_validation") from exc

    # A backdated entry still spends the learner's hours and still snapshots
    # the instructor into a document they will sign, so both are told.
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
    return lesson, official_entry


def _keeps_its_slot(lesson, payload):
    return (
        payload["starts_at"] == lesson.starts_at
        and payload["ends_at"] == lesson.ends_at
        and payload["instructor"].id == lesson.instructor_id
        and getattr(payload["enrollment"], "id", None) == lesson.enrollment_id
        and getattr(payload["driving_hour_balance"], "id", None) == lesson.driving_hour_balance_id
    )


@transaction.atomic
def reschedule_school_driving_lesson(*, membership, lesson_uuid, data, cancelled_by):
    lesson = _get_school_lesson_for_update(membership, lesson_uuid)
    if lesson.status not in ACTIVE_LESSON_PROPOSAL_STATUSES:
        raise ValidationError(
            "Można przełożyć tylko zaplanowaną lekcję albo aktywną propozycję.",
            code="lesson_not_reschedulable",
        )

    # The resolver checks availability on the instructor the lesson ends up with, within reach.
    payload = resolve_scheduled_lesson_payload(
        membership.school,
        data,
        lesson=lesson,
        staff_viewer=membership,
        include_conflict_details=True,
    )

    old_enrollment = lesson.enrollment
    requires_confirmation = data.get("requiresStudentConfirmation", False)
    replacement_status = lesson.status
    if requires_confirmation and lesson.status == DrivingLessonStatus.SCHEDULED:
        replacement_status = DrivingLessonStatus.PROPOSED
    if replacement_status == DrivingLessonStatus.PROPOSED:
        validate_lesson_proposal_start(payload["starts_at"])

    # Only the place, the topic or the vehicle changed: the lesson keeps its
    # identity and history, and nobody is told it moved, because it did not.
    if _keeps_its_slot(lesson, payload) and replacement_status == lesson.status:
        for field, value in payload.items():
            setattr(lesson, field, value)
        lesson.save(update_fields=[*payload, "updated_at"])
        return lesson

    lesson.cancel(reason="Lekcja przełożona na inny termin.", cancelled_by=cancelled_by)

    new_lesson = DrivingLesson.objects.create(
        **payload,
        status=replacement_status,
        rescheduled_from=lesson,
    )
    update_enrollment_next_lesson(old_enrollment)
    if new_lesson.enrollment_id and (
        old_enrollment is None or new_lesson.enrollment_id != old_enrollment.id
    ):
        update_enrollment_next_lesson(new_lesson.enrollment)
    if new_lesson.status == DrivingLessonStatus.PROPOSED:
        notify_lesson_proposed(new_lesson)
    else:
        notify_student_lesson_rescheduled(new_lesson)
    return new_lesson


@transaction.atomic
def cancel_school_driving_lesson(*, membership, lesson_uuid, reason, cancelled_by):
    lesson = _get_school_lesson_for_update(membership, lesson_uuid)
    if lesson.status not in ACTIVE_LESSON_PROPOSAL_STATUSES:
        raise ValidationError(
            "Można odwołać tylko zaplanowaną lekcję albo aktywną propozycję.",
            code="lesson_not_cancellable",
        )

    lesson.cancel(reason=reason, cancelled_by=cancelled_by)
    update_enrollment_next_lesson(lesson.enrollment)
    create_lesson_notification(
        lesson,
        UserNotificationType.LESSON_CANCELLED,
        "Odwołano jazdę",
        (
            f"Twoja jazda w {lesson.school.name} zaplanowana "
            f"na {build_lesson_time_label(lesson)} została odwołana. "
            f"Powód: {lesson.cancellation_reason}"
        ),
    )
    return lesson
