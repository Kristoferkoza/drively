import logging

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.users.models import UserNotificationType

from ..models import DrivingLesson, DrivingLessonStatus
from ..models.choices import LessonDocumentationAuditAction, LessonDocumentationReminderLevel
from ..permissions import has_school_permission
from ..selectors.object_scope import visible_to
from .availability import create_availability_date_exception, is_lesson_within_availability
from .course_closure import assert_enrollment_open
from .lesson_documentation import (
    ensure_lesson_completion_documentation,
    record_lesson_documentation_audit_event,
)
from .lesson_documentation_reminders import send_documentation_reminder
from .lessons import (
    build_lesson_time_label,
    can_complete_driving_lesson,
    can_mark_driving_lesson_no_show,
    create_lesson_notification,
    create_staff_lesson_notification,
    get_student_response_lesson_statuses,
    resolve_scheduled_lesson_payload,
    update_enrollment_next_lesson,
    validate_lesson_proposal_start,
)

logger = logging.getLogger(__name__)


def _get_school_lesson_for_update(membership, lesson_uuid):
    """The lesson this membership may change, or 404.

    Scoped, not merely school-filtered. Every mutation below reaches a lesson by
    uuid, and a uuid is supplied by the caller, so without this a member scoped
    to one branch could cancel, reschedule or no-show a colleague's lesson in
    another simply by naming it. 404 rather than 403 on purpose: a row outside
    the scope should not confirm that it exists.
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
    # QA-WEB-074: unlike a student's self-service booking, the office is a
    # candidate for naming the blocking lesson's counterpart. `membership`
    # doubles as `viewer_membership` inside `resolve_scheduled_lesson_payload`,
    # which still narrows the detail to this membership's own branch scope
    # (QA-SEC-002); the block itself stays school-wide either way.
    payload = resolve_scheduled_lesson_payload(membership, data, include_conflict_details=True)
    # L26-KUR-03: a closed course already has its register entry written; a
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
        create_lesson_notification(
            lesson,
            UserNotificationType.LESSON_PROPOSED,
            "Potwierdź termin jazdy",
            (
                f"{lesson.school.name} proponuje jazdę "
                f"na {build_lesson_time_label(lesson)}. Potwierdź termin "
                "najpóźniej 24 godziny przed startem."
            ),
        )
        create_staff_lesson_notification(
            lesson,
            UserNotificationType.LESSON_PROPOSED,
            "Wysłano propozycję jazdy",
            ("Wysłano kursantowi propozycję jazdy na " f"{build_lesson_time_label(lesson)}."),
        )
    return lesson


@transaction.atomic
def record_backdated_school_driving_lesson(*, membership, data, recorded_by, completion_note=""):
    """Record a driving lesson that already happened but was never scheduled.

    Office/owner only (`canManageLessons`): the same gate that already guards
    every other new lesson. Creates the lesson directly in the past and
    completes it inside one transaction, so a lesson entered this way is
    never left sitting as a "scheduled" past lesson waiting for a second step
    - the settlement queue is for lessons the school forgot to close, not a
    required second click for lessons the office is entering on purpose
    (QA-WEB-010).
    """
    if not has_school_permission(membership, "canManageLessons"):
        raise PermissionDenied("Nie masz uprawnień do zapisania jazdy, która już się odbyła.")

    payload = resolve_scheduled_lesson_payload(membership, data, allow_backdated=True)
    # QA-WEB-011: a lesson outcome cannot precede the lesson, the same rule
    # `complete_school_driving_lesson`/`mark_school_driving_lesson_no_show`
    # already enforce. `allow_backdated=True` above removes the "only
    # future" bound entirely rather than inverting it, so this is the only
    # place left that refuses a *future* `startsAt` on this path - without
    # it, this endpoint could mark a lesson that has not happened yet as
    # COMPLETED, consuming practice hours and writing a signed register
    # entry for a drive that never took place.
    if payload["starts_at"] > timezone.now():
        raise ValidationError({"startsAt": "Wpis wsteczny dotyczy jazdy, która już się odbyła."})
    # L26-KUR-03: a closed course's register entry is already written; a
    # backdated lesson added afterwards would make that entry wrong twice over.
    assert_enrollment_open(payload.get("enrollment"))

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
        raise ValidationError(exc.messages) from exc

    # Same student/instructor notifications as an ordinary completion
    # (`complete_school_driving_lesson`): a backdated entry still spends the
    # student's practice hours and still snapshots the instructor's name
    # into a document they will be asked to sign, so both should hear about
    # it rather than discover it only by reading the audit log.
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


@transaction.atomic
def reschedule_school_driving_lesson(*, membership, lesson_uuid, data, cancelled_by):
    lesson = _get_school_lesson_for_update(membership, lesson_uuid)
    if lesson.status not in get_student_response_lesson_statuses():
        raise ValidationError("Można przełożyć tylko zaplanowaną lekcję albo aktywną propozycję.")

    extend_availability = data.get("extendAvailability", False)
    new_starts_at = data.get("startsAt")
    new_ends_at = data.get("endsAt")

    if extend_availability and new_starts_at and new_ends_at:
        local_start = timezone.localtime(new_starts_at)
        local_end = timezone.localtime(new_ends_at)
        create_availability_date_exception(
            membership.school,
            lesson.instructor,
            {
                "date": local_start.date(),
                "starts_at": local_start.time(),
                "ends_at": local_end.time(),
                "is_available": True,
                "note": "Dostępność dodana przy przeniesieniu jazdy.",
            },
        )
    elif (
        new_starts_at
        and new_ends_at
        and not is_lesson_within_availability(
            membership.school, lesson.instructor, new_starts_at, new_ends_at
        )
    ):
        raise ValidationError({"availability": ["outside_instructor_availability"]})

    payload = resolve_scheduled_lesson_payload(
        membership,
        data,
        lesson=lesson,
        include_conflict_details=True,
    )

    old_enrollment = lesson.enrollment
    requires_confirmation = data.get("requiresStudentConfirmation", False)
    replacement_status = lesson.status
    if requires_confirmation and lesson.status == DrivingLessonStatus.SCHEDULED:
        replacement_status = DrivingLessonStatus.PROPOSED
    if replacement_status == DrivingLessonStatus.PROPOSED:
        validate_lesson_proposal_start(payload["starts_at"])

    lesson.status = DrivingLessonStatus.CANCELLED
    lesson.cancellation_reason = "Lekcja przełożona na inny termin."
    lesson.cancelled_by = cancelled_by
    lesson.cancelled_at = timezone.now()
    lesson.save(
        update_fields=[
            "status",
            "cancellation_reason",
            "cancelled_by",
            "cancelled_at",
            "updated_at",
        ]
    )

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
        create_lesson_notification(
            new_lesson,
            UserNotificationType.LESSON_PROPOSED,
            "Potwierdź termin jazdy",
            (
                f"{new_lesson.school.name} proponuje jazdę "
                f"na {build_lesson_time_label(new_lesson)}. Potwierdź termin "
                "najpóźniej 24 godziny przed startem."
            ),
        )
        create_staff_lesson_notification(
            new_lesson,
            UserNotificationType.LESSON_PROPOSED,
            "Wysłano propozycję jazdy",
            ("Wysłano kursantowi propozycję jazdy na " f"{build_lesson_time_label(new_lesson)}."),
        )
    else:
        create_lesson_notification(
            new_lesson,
            UserNotificationType.LESSON_RESCHEDULED,
            "Zmieniono termin jazdy",
            (
                f"Twoja jazda w {new_lesson.school.name} została przełożona "
                f"na {build_lesson_time_label(new_lesson)}."
            ),
        )
    return new_lesson


@transaction.atomic
def cancel_school_driving_lesson(*, membership, lesson_uuid, reason, cancelled_by):
    lesson = _get_school_lesson_for_update(membership, lesson_uuid)
    if lesson.status not in get_student_response_lesson_statuses():
        raise ValidationError("Można odwołać tylko zaplanowaną lekcję albo aktywną propozycję.")

    lesson.status = DrivingLessonStatus.CANCELLED
    lesson.cancellation_reason = reason
    lesson.cancelled_by = cancelled_by
    lesson.cancelled_at = timezone.now()
    lesson.save(
        update_fields=[
            "status",
            "cancellation_reason",
            "cancelled_by",
            "cancelled_at",
            "updated_at",
        ]
    )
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


@transaction.atomic
def complete_school_driving_lesson(
    *,
    membership,
    lesson_uuid,
    completed_by,
    completion_note,
):
    lesson = _get_school_lesson_for_update(membership, lesson_uuid)
    if not can_complete_driving_lesson(membership, lesson):
        raise PermissionDenied("Nie masz uprawnień do oznaczenia tej lekcji jako zakończonej.")

    if lesson.status == DrivingLessonStatus.NO_SHOW:
        raise ValidationError("Nieobecności nie można oznaczyć jako zakończonej.")

    if lesson.status != DrivingLessonStatus.SCHEDULED:
        raise ValidationError("Można zakończyć tylko zaplanowaną lekcję.")

    # QA-WEB-011: a lesson outcome cannot precede the lesson. The scheduling
    # side already walls off the past (`validate_lesson_proposal_start` /
    # `resolve_scheduled_lesson_payload` in lessons.py refuse a `starts_at`
    # that is not in the future); closing must wall off the same edge, or a
    # lesson booked for tomorrow can be recorded as done today.
    if lesson.starts_at > timezone.now():
        raise ValidationError("Można zakończyć tylko lekcję, która się już zaczęła.")

    try:
        lesson.complete(
            completed_by=completed_by,
            completion_note=completion_note,
        )
        official_entry, _teaching_note = ensure_lesson_completion_documentation(
            lesson=lesson, created_by=completed_by
        )
    except DjangoValidationError as exc:
        raise ValidationError(exc.messages) from exc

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
    if not can_mark_driving_lesson_no_show(membership, lesson):
        raise PermissionDenied("Nie masz uprawnień do oznaczenia nieobecności.")

    if lesson.status != DrivingLessonStatus.SCHEDULED:
        raise ValidationError("Nieobecność można oznaczyć tylko dla zaplanowanej lekcji.")

    # QA-WEB-011: see the matching check in `complete_school_driving_lesson`.
    if lesson.starts_at > timezone.now():
        raise ValidationError("Nieobecność można oznaczyć tylko dla lekcji, która się już zaczęła.")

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
