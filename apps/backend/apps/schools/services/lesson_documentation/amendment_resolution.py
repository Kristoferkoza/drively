from datetime import datetime
from decimal import Decimal

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.users.models import UserNotificationType

from ...models import (
    CourseEnrollment,
    DrivingHourBalance,
    DrivingLessonStatus,
    LessonDocumentationAuditAction,
    LessonEntryAmendment,
    LessonEntryAmendmentStatus,
    LessonOfficialEntry,
)
from ..course_closure import assert_enrollment_open
from ..lesson_conflicts import build_lesson_time_label
from ..lesson_daily_limit import describe_documented_daily_practice_excess
from ..lesson_practice_units import calculate_practice_units_from_time_range
from ..lessons import create_lesson_notification
from .access import can_correct_lesson_official_entry
from .amendments import (
    LESSON_ENTRY_AMENDMENT_FIELDS,
    STATUS_AMENDMENT_LESSON_NOTE,
    _hash_old_value,
    _parse_amendment_value,
    get_lesson_status_amendment_options,
    refuse_while_another_amendment_pends,
)
from .audit import record_lesson_documentation_audit_event
from .extractors import _get_duration_minutes_from_times
from .lookup import get_lesson_for_documentation_write

# An approved correction of these moves the entry's units, and with them the course counter
# and the § 11 day; a corrected length recomputes the units, as the card requires.
UNIT_MOVING_FIELDS = frozenset({"practiceUnits", "startedAt", "endedAt"})


def _get_lesson_entry_amendment_for_resolution(*, membership, lesson_uuid, amendment_uuid):
    lesson = get_lesson_for_documentation_write(membership=membership, lesson_uuid=lesson_uuid)
    if not can_correct_lesson_official_entry(membership, lesson):
        raise PermissionDenied(
            "Nie masz uprawnień do rozpatrzenia korekty tego wpisu.",
            code="amendment_resolution_forbidden",
        )

    amendment = get_object_or_404(
        LessonEntryAmendment.objects.select_for_update(of=("self",))
        .select_related(
            "official_entry",
            "official_entry__locked_by",
            "school",
            "lesson",
            "membership",
            "requested_by",
            "resolved_by",
        )
        .filter(school=membership.school, lesson=lesson),
        uuid=amendment_uuid,
    )
    if amendment.status != LessonEntryAmendmentStatus.PENDING:
        raise ValidationError("Tę korektę już rozpatrzono.", code="amendment_already_resolved")
    return lesson, amendment


def _mark_amendment_resolved(amendment, *, status, resolved_by, resolution_note):
    amendment.status = status
    amendment.resolved_by = resolved_by
    amendment.resolved_at = timezone.now()
    amendment.resolution_note = (resolution_note or "").strip()
    amendment.save(
        update_fields=[
            "status",
            "resolved_by",
            "resolved_at",
            "resolution_note",
            # Always included: only an approved correction of the units or the
            # hours sets it, so every other path saves back the `None` it was.
            "practice_done_synced_at",
            "updated_at",
        ]
    )
    return amendment


def _apply_practice_units_correction(official_entry, *, delta):
    """Move `practice_done` by exactly what an approved correction changed in the entry's units.

    Signed rather than recomputed, and never clamped, because hours above the course's plan should stay visible.
    """
    if not official_entry.enrollment_id:
        return
    enrollment = CourseEnrollment.objects.select_for_update(of=("self",)).get(
        pk=official_entry.enrollment_id,
    )
    enrollment.practice_done = max(Decimal("0.00"), enrollment.practice_done + delta)
    enrollment.save(update_fields=["practice_done", "updated_at"])


def _reconcile_entry_day(official_entry, field_name, update_fields):
    """Keep the day the entry claims and the clock it records saying one thing.

    A correction across midnight otherwise left one day in `lesson_date` and another in `started_at`; rebuilt from the local wall clock, because a day is not always 24 hours.
    """
    if field_name == "startedAt":
        official_entry.lesson_date = timezone.localtime(official_entry.started_at).date()
        update_fields.add("lesson_date")
        return

    if field_name != "lessonDate":
        return

    started = timezone.localtime(official_entry.started_at)
    span = official_entry.ended_at - official_entry.started_at
    official_entry.started_at = timezone.make_aware(
        datetime.combine(official_entry.lesson_date, started.time()),
        timezone.get_current_timezone(),
    )
    # A drive that runs past midnight keeps ending on the day after the one the
    # entry names, which is what the date following the start means.
    official_entry.ended_at = official_entry.started_at + span
    update_fields.update({"started_at", "ended_at"})


def _follow_entry_with_the_lesson(lesson, official_entry):
    """Move the lesson record onto the hours the entry now records.

    The lesson keeps its `practice_units`: a package lesson consumed them from the balance, and a status correction releases that amount back.
    """
    if lesson.starts_at == official_entry.started_at and lesson.ends_at == official_entry.ended_at:
        return
    lesson.starts_at = official_entry.started_at
    lesson.ends_at = official_entry.ended_at
    lesson.save(update_fields=["starts_at", "ends_at", "updated_at"])


@transaction.atomic
def approve_lesson_entry_amendment(*, membership, lesson_uuid, amendment_uuid, data, resolved_by):
    lesson, amendment = _get_lesson_entry_amendment_for_resolution(
        membership=membership,
        lesson_uuid=lesson_uuid,
        amendment_uuid=amendment_uuid,
    )
    if amendment.field_name == "status":
        return _approve_lesson_status_amendment(
            lesson=lesson,
            amendment=amendment,
            membership=membership,
            data=data,
            resolved_by=resolved_by,
        )
    # Requested while the drive was completed, but a status correction approved since then
    # released its hours; moving them now would credit a drive that did not happen.
    if lesson.status != DrivingLessonStatus.COMPLETED:
        raise ValidationError(
            "Korektę można zatwierdzić tylko dla zakończonej lekcji.", code="lesson_not_completed"
        )

    official_entry = (
        LessonOfficialEntry.objects.select_related("enrollment")
        # `of=("self",)` only: `enrollment` is a nullable FK, and Postgres
        # refuses `FOR UPDATE` on the nullable side of an outer join.
        .select_for_update(of=("self",)).get(pk=amendment.official_entry_id)
    )
    # The same guard as the request side, re-checked at approval
    # time so a course closed between request and approval cannot still slip
    # a correction into a frozen register entry.
    assert_enrollment_open(official_entry.enrollment)
    if amendment.field_name not in LESSON_ENTRY_AMENDMENT_FIELDS:
        raise ValidationError("Nieobsługiwane pole korekty.", code="unsupported_amendment_field")

    model_field, _field_label = LESSON_ENTRY_AMENDMENT_FIELDS[amendment.field_name]
    current_value = getattr(official_entry, model_field)
    if _hash_old_value(current_value) != amendment.old_value_hash:
        raise ValidationError(
            "Nie można zatwierdzić korekty, bo aktualna wartość pola "
            "zmieniła się po jej zgłoszeniu.",
            code="value_changed_since_request",
        )

    parsed_value = _parse_amendment_value(amendment.field_name, amendment.new_value)
    units_before = official_entry.practice_units
    setattr(official_entry, model_field, parsed_value)
    update_fields = {model_field, "updated_by", "updated_at"}
    _reconcile_entry_day(official_entry, amendment.field_name, update_fields)
    if amendment.field_name in {"startedAt", "endedAt"}:
        official_entry.duration_minutes = _get_duration_minutes_from_times(
            official_entry.started_at,
            official_entry.ended_at,
        )
        official_entry.practice_units = calculate_practice_units_from_time_range(
            official_entry.started_at,
            official_entry.ended_at,
        )
        update_fields |= {"duration_minutes", "practice_units"}
    official_entry.updated_by = resolved_by
    try:
        official_entry.full_clean()
    except DjangoValidationError as exc:
        raise ValidationError(exc.message_dict or exc.messages, code="model_validation") from exc

    official_entry.save(update_fields=[*update_fields])

    if amendment.field_name in {"startedAt", "endedAt", "lessonDate"}:
        _follow_entry_with_the_lesson(lesson, official_entry)

    if amendment.field_name in UNIT_MOVING_FIELDS:
        _apply_practice_units_correction(
            official_entry, delta=official_entry.practice_units - units_before
        )
        amendment.practice_done_synced_at = timezone.now()

    _mark_amendment_resolved(
        amendment,
        status=LessonEntryAmendmentStatus.APPROVED,
        resolved_by=resolved_by,
        resolution_note=data.get("resolutionNote", ""),
    )
    metadata = {
        "amendmentUuid": str(amendment.uuid),
        "fieldName": amendment.field_name,
        "source": "documentation_amendment",
    }
    # A correction documents a drive that happened, so the daily cap planning
    # enforces cannot refuse it. Owner's ruling: it goes through and leaves a
    # trace, so raising hours here cannot become the way around that limit.
    if amendment.field_name in UNIT_MOVING_FIELDS:
        excess = describe_documented_daily_practice_excess(official_entry)
        if excess is not None:
            metadata.update(excess)
    record_lesson_documentation_audit_event(
        action=LessonDocumentationAuditAction.AMENDMENT_APPROVED,
        membership=membership,
        lesson=lesson,
        actor=resolved_by,
        official_entry=official_entry,
        metadata=metadata,
    )
    return amendment


def _release_lesson_completion_credit(lesson, *, entry_units):
    """Hand back whatever `complete()` credited, locked.

    The course gets back `entry_units`, what the entry holds now, because approved corrections moved the counter by their deltas since `complete()` credited the lesson's units.
    ponytail: a balance-sourced lesson may also have credited a matched enrolment, and only the balance half is released here.
    """
    if lesson.driving_hour_balance_id:
        # The balance alone, in the refund unwind's order, and no joined order: a join is a
        # snapshot from before the wait, and release_units must see a refund committed during it.
        balance = DrivingHourBalance.objects.select_for_update(of=("self",)).get(
            pk=lesson.driving_hour_balance_id
        )
        balance.release_units(lesson.practice_units)
    elif lesson.enrollment_id:
        # A freshly locked row, not the `select_related` cache, so the release
        # saves under this transaction's lock rather than a read from before it.
        lesson.enrollment = CourseEnrollment.objects.select_for_update(of=("self",)).get(
            pk=lesson.enrollment_id,
        )
        lesson.release_enrollment_progress(entry_units)


def _approve_lesson_status_amendment(*, lesson, amendment, membership, data, resolved_by):
    if _hash_old_value(lesson.status) != amendment.old_value_hash:
        raise ValidationError(
            "Nie można zatwierdzić korekty, bo aktualna wartość pola "
            "zmieniła się po jej zgłoszeniu.",
            code="value_changed_since_request",
        )
    new_status = amendment.new_value
    if new_status not in get_lesson_status_amendment_options(lesson.status):
        raise ValidationError(
            "Status tej lekcji nie jest już korygowalny do tej wartości.",
            code="status_no_longer_amendable",
        )
    assert_enrollment_open(lesson.enrollment)
    refuse_while_another_amendment_pends(lesson, amendment=amendment)

    if lesson.status != DrivingLessonStatus.COMPLETED:
        # PR2 adds the reverse direction (cancelled/no-show -> completed),
        # which needs an official entry to be created at approval time
        # rather than assumed to exist.
        raise ValidationError(
            "Ten kierunek korekty statusu nie jest jeszcze obsługiwany.",
            code="unsupported_status_transition",
        )

    now = timezone.now()
    try:
        _release_lesson_completion_credit(
            lesson, entry_units=amendment.official_entry.practice_units
        )
    except DjangoValidationError as exc:
        raise ValidationError(exc.messages, code="model_validation") from exc
    lesson.completed_by = None
    lesson.completion_note = ""
    lesson.completed_at = None
    lesson.hours_forfeited = False
    update_fields = {
        "status",
        "completed_by",
        "completion_note",
        "completed_at",
        "hours_forfeited",
        "updated_at",
    }
    if new_status == DrivingLessonStatus.CANCELLED:
        lesson.status = DrivingLessonStatus.CANCELLED
        lesson.cancellation_reason = STATUS_AMENDMENT_LESSON_NOTE
        lesson.cancelled_by = resolved_by
        lesson.cancelled_at = now
        update_fields |= {"cancellation_reason", "cancelled_by", "cancelled_at"}
    else:
        lesson.status = DrivingLessonStatus.NO_SHOW
        lesson.no_show_note = STATUS_AMENDMENT_LESSON_NOTE
        lesson.no_show_marked_by = resolved_by
        lesson.no_show_marked_at = now
        update_fields |= {"no_show_note", "no_show_marked_by", "no_show_marked_at"}
    lesson.save(update_fields=list(update_fields))

    _mark_amendment_resolved(
        amendment,
        status=LessonEntryAmendmentStatus.APPROVED,
        resolved_by=resolved_by,
        resolution_note=data.get("resolutionNote", ""),
    )
    record_lesson_documentation_audit_event(
        action=LessonDocumentationAuditAction.AMENDMENT_APPROVED,
        membership=membership,
        lesson=lesson,
        actor=resolved_by,
        official_entry=amendment.official_entry,
        metadata={
            "amendmentUuid": str(amendment.uuid),
            "fieldName": "status",
            "source": "documentation_amendment",
        },
    )
    create_lesson_notification(
        lesson,
        UserNotificationType.SYSTEM,
        "Poprawiono status jazdy",
        (
            f"Status Twojej jazdy w {lesson.school.name} z "
            f"{build_lesson_time_label(lesson)} został skorygowany."
        ),
    )
    return amendment


@transaction.atomic
def reject_lesson_entry_amendment(*, membership, lesson_uuid, amendment_uuid, data, resolved_by):
    lesson, amendment = _get_lesson_entry_amendment_for_resolution(
        membership=membership,
        lesson_uuid=lesson_uuid,
        amendment_uuid=amendment_uuid,
    )
    _mark_amendment_resolved(
        amendment,
        status=LessonEntryAmendmentStatus.REJECTED,
        resolved_by=resolved_by,
        resolution_note=data.get("resolutionNote", ""),
    )
    record_lesson_documentation_audit_event(
        action=LessonDocumentationAuditAction.AMENDMENT_REJECTED,
        membership=membership,
        lesson=lesson,
        actor=resolved_by,
        official_entry=amendment.official_entry,
        metadata={
            "amendmentUuid": str(amendment.uuid),
            "fieldName": amendment.field_name,
            "source": "documentation_amendment",
        },
    )
    return amendment
