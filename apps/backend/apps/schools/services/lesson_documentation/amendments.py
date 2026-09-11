import hashlib
from datetime import datetime
from decimal import Decimal, InvalidOperation

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_date, parse_datetime
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.users.models import UserNotificationType

from ...models import (
    CourseEnrollment,
    DrivingHourBalance,
    DrivingLesson,
    DrivingLessonStatus,
    LessonDocumentationAuditAction,
    LessonEntryAmendment,
    LessonEntryAmendmentStatus,
    LessonOfficialEntry,
)
from ..course_closure import assert_enrollment_open
from ..lesson_daily_limit import describe_documented_daily_practice_excess
from ..lessons import build_lesson_time_label, create_lesson_notification
from .access import can_correct_lesson_official_entry, can_view_lesson_documentation
from .audit import record_lesson_documentation_audit_event
from .completion import ensure_lesson_completion_documentation
from .entry_state import _is_official_entry_frozen
from .extractors import _get_duration_minutes_from_times
from .lookup import get_lesson_for_documentation_write

LESSON_ENTRY_AMENDMENT_FIELDS = {
    "lessonDate": ("lesson_date", "Data lekcji"),
    "startedAt": ("started_at", "Godzina rozpoczęcia"),
    "endedAt": ("ended_at", "Godzina zakończenia"),
    "durationMinutes": ("duration_minutes", "Czas trwania"),
    "practiceUnits": ("practice_units", "Jednostki praktyczne"),
    "kilometers": ("kilometers", "Kilometry"),
    "officialTopic": ("official_topic", "Temat oficjalny"),
    "vehicleRegistrationSnapshot": (
        "vehicle_registration_snapshot",
        "Numer rejestracyjny pojazdu",
    ),
    "instructorRecordNumberSnapshot": (
        "instructor_record_number_snapshot",
        "Numer ewidencyjny instruktora",
    ),
    # `status` is not a `LessonOfficialEntry` field (`model_field` is `None`),
    # so it takes its own branch in every function below instead of the
    # generic `setattr(official_entry, model_field, ...)` path.
    "status": (None, "Status lekcji"),
}

# Corrections that can change how many practical hours a calendar day holds.
# `endedAt` and `durationMinutes` are not among them: the cap counts units on
# the day the drive began, so neither can cause a breach.
DAILY_LIMIT_SENSITIVE_FIELDS = frozenset({"practiceUnits", "startedAt"})

# Which terminal status a closed lesson may be corrected to. No open status is
# ever a target: a closure cannot be undone from the app, only pointed at the
# right closed status.
LESSON_STATUS_AMENDMENT_TARGETS = {
    DrivingLessonStatus.COMPLETED: {
        DrivingLessonStatus.CANCELLED: "Odwołana",
        DrivingLessonStatus.NO_SHOW: "Nieobecność",
    },
}

# `cancellation_reason` reaches the student and is a 255-char field, while an
# amendment's own `reason` is an internal justification of any length, so the
# lesson gets this neutral note and the real reason stays on the record.
STATUS_AMENDMENT_LESSON_NOTE = "Status jazdy skorygowany przez szkołę."


def get_lesson_status_amendment_options(lesson_status):
    return dict(LESSON_STATUS_AMENDMENT_TARGETS.get(lesson_status, {}))


def get_lesson_entry_amendment_fields(*, lesson=None):
    """The fields a correction may target.

    Without a lesson every field is offered, because the POST path checks
    inside the locked service call. With one, the list drops to what this
    lesson's write would accept, so the form never offers a correction the
    write would refuse.
    """
    fields = dict(LESSON_ENTRY_AMENDMENT_FIELDS)
    if lesson is None:
        return fields
    if not get_lesson_status_amendment_options(lesson.status):
        fields.pop("status", None)
    official_entry = getattr(lesson, "official_entry", None)
    if official_entry is None or not _is_official_entry_frozen(official_entry):
        fields = {"status": fields["status"]} if "status" in fields else {}
    return fields


def _normalize_value_for_hash(value) -> str:
    if value is None:
        return ""
    if hasattr(value, "isoformat"):
        return value.isoformat()
    return str(value)


def _hash_old_value(value) -> str:
    normalized = _normalize_value_for_hash(value)
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


def get_lesson_entry_amendments_queryset(*, membership, lesson_uuid):
    """Return `(lesson, queryset)`.

    The lesson comes back too so the view can compute which
    `status` corrections this particular lesson currently offers, without a
    second lookup and a second permission check.
    """
    lesson = get_object_or_404(
        DrivingLesson.objects.select_related(
            "school",
            "instructor",
            "official_entry",
        ).filter(school=membership.school),
        uuid=lesson_uuid,
    )
    if not can_correct_lesson_official_entry(membership, lesson):
        raise PermissionDenied("Nie masz dostępu do korekt dokumentacji tej lekcji.")

    queryset = (
        LessonEntryAmendment.objects.select_related(
            "official_entry",
            "school",
            "lesson",
            "membership",
            "requested_by",
            "resolved_by",
        )
        .filter(school=membership.school, lesson=lesson)
        .order_by("-created_at", "-id")
    )
    return lesson, queryset


@transaction.atomic
def request_lesson_entry_amendment(*, membership, lesson_uuid, data, requested_by):
    lesson = get_lesson_for_documentation_write(membership=membership, lesson_uuid=lesson_uuid)

    if not can_view_lesson_documentation(membership, lesson):
        raise PermissionDenied("Nie masz dostępu do dokumentacji tej lekcji.")
    if not can_correct_lesson_official_entry(membership, lesson):
        raise PermissionDenied("Nie masz uprawnień do zgłoszenia korekty tego wpisu.")

    if data["fieldName"] == "status":
        # `status` has no plain-edit path anywhere, frozen entry or not, so
        # this branch skips the frozen check below.
        return _request_lesson_status_amendment(
            lesson=lesson,
            data=data,
            requested_by=requested_by,
            membership=membership,
        )

    if lesson.status != DrivingLessonStatus.COMPLETED:
        raise ValidationError("Korektę można zgłosić tylko dla zakończonej lekcji.")

    official_entry, teaching_note = ensure_lesson_completion_documentation(
        lesson=lesson,
        created_by=requested_by,
    )
    official_entry = (
        LessonOfficialEntry.objects.select_related("enrollment")
        # `of=("self",)` only: `enrollment` is a nullable FK, and Postgres
        # refuses `FOR UPDATE` on the nullable side of an outer join.
        .select_for_update(of=("self",)).get(pk=official_entry.pk)
    )
    # Guards the enrollment this entry's hours belong to, which for a
    # package-hour lesson is the matched one rather than the lesson's. A closed
    # course's register entry is frozen, so a correction would target a counter
    # nothing reads.
    assert_enrollment_open(official_entry.enrollment)
    if not _is_official_entry_frozen(official_entry):
        raise ValidationError(
            "Ten wpis nie jest jeszcze podpisany ani zablokowany. Użyj zwykłej edycji."
        )

    api_field = data["fieldName"]
    model_field, field_label = LESSON_ENTRY_AMENDMENT_FIELDS[api_field]
    if LessonEntryAmendment.objects.filter(
        official_entry=official_entry,
        field_name=api_field,
        status=LessonEntryAmendmentStatus.PENDING,
    ).exists():
        raise ValidationError({"fieldName": "Istnieje już oczekująca korekta tego pola."})

    current_value = getattr(official_entry, model_field)
    amendment = LessonEntryAmendment.objects.create(
        official_entry=official_entry,
        school=lesson.school,
        lesson=lesson,
        membership=membership,
        requested_by=requested_by,
        status=LessonEntryAmendmentStatus.PENDING,
        field_name=api_field,
        field_label=field_label,
        old_value_hash=_hash_old_value(current_value),
        new_value=data["newValue"].strip(),
        reason=data["reason"].strip(),
    )
    record_lesson_documentation_audit_event(
        action=LessonDocumentationAuditAction.AMENDMENT_REQUESTED,
        membership=membership,
        lesson=lesson,
        actor=requested_by,
        official_entry=official_entry,
        teaching_note=teaching_note,
        metadata={
            "amendmentUuid": str(amendment.uuid),
            "fieldName": api_field,
            "source": "documentation_amendment",
        },
    )
    return amendment


def _request_lesson_status_amendment(*, lesson, data, requested_by, membership):
    options = get_lesson_status_amendment_options(lesson.status)
    if not options:
        raise ValidationError("Status tej lekcji nie jest korygowalny.")
    assert_enrollment_open(lesson.enrollment)

    new_status = data["newValue"].strip()
    if new_status not in options:
        raise ValidationError({"newValue": "Nieprawidłowy docelowy status lekcji."})
    if LessonEntryAmendment.objects.filter(
        lesson=lesson,
        field_name="status",
        status=LessonEntryAmendmentStatus.PENDING,
    ).exists():
        raise ValidationError({"fieldName": "Istnieje już oczekująca korekta tego pola."})

    # The entry always exists for a COMPLETED lesson (`complete_school_driving_lesson`
    # creates it immediately), but calling this rather than assuming keeps the
    # same guarantee the other fields rely on.
    official_entry, teaching_note = ensure_lesson_completion_documentation(
        lesson=lesson,
        created_by=requested_by,
    )
    amendment = LessonEntryAmendment.objects.create(
        official_entry=official_entry,
        school=lesson.school,
        lesson=lesson,
        membership=membership,
        requested_by=requested_by,
        status=LessonEntryAmendmentStatus.PENDING,
        field_name="status",
        field_label="Status lekcji",
        old_value_hash=_hash_old_value(lesson.status),
        new_value=new_status,
        reason=data["reason"].strip(),
    )
    record_lesson_documentation_audit_event(
        action=LessonDocumentationAuditAction.AMENDMENT_REQUESTED,
        membership=membership,
        lesson=lesson,
        actor=requested_by,
        official_entry=official_entry,
        teaching_note=teaching_note,
        metadata={
            "amendmentUuid": str(amendment.uuid),
            "fieldName": "status",
            "source": "documentation_amendment",
        },
    )
    return amendment


def _parse_amendment_value(api_field, raw_value):
    value = (raw_value or "").strip()
    if api_field == "lessonDate":
        parsed = parse_date(value)
        if parsed is None:
            raise ValidationError({"newValue": "Podaj poprawną datę w formacie ISO."})
        return parsed
    if api_field in {"startedAt", "endedAt"}:
        parsed = parse_datetime(value)
        if parsed is None:
            raise ValidationError({"newValue": "Podaj poprawną datę i godzinę w formacie ISO."})
        if timezone.is_naive(parsed):
            parsed = timezone.make_aware(parsed, timezone.get_current_timezone())
        return parsed
    if api_field == "durationMinutes":
        try:
            parsed = int(value)
        except (TypeError, ValueError) as exc:
            raise ValidationError({"newValue": "Podaj poprawną liczbę minut."}) from exc
        if parsed < 1 or parsed > 600:
            raise ValidationError(
                {"newValue": "Czas trwania musi mieścić się w zakresie 1-600 minut."}
            )
        return parsed
    if api_field in {"practiceUnits", "kilometers"}:
        try:
            parsed = Decimal(value.replace(",", "."))
        except (AttributeError, InvalidOperation) as exc:
            raise ValidationError({"newValue": "Podaj poprawną wartość liczbową."}) from exc
        if api_field == "practiceUnits" and (parsed < Decimal("0.25") or parsed > Decimal("10.00")):
            raise ValidationError(
                {"newValue": ("Jednostki praktyczne muszą mieścić się w zakresie 0.25-10.00.")}
            )
        if api_field == "kilometers" and (parsed < Decimal("0.0") or parsed > Decimal("1000.0")):
            raise ValidationError(
                {"newValue": "Kilometry muszą mieścić się w zakresie 0.0-1000.0."}
            )
        return parsed
    return value


def _get_lesson_entry_amendment_for_resolution(*, membership, lesson_uuid, amendment_uuid):
    lesson = get_lesson_for_documentation_write(membership=membership, lesson_uuid=lesson_uuid)

    if not can_view_lesson_documentation(membership, lesson):
        raise PermissionDenied("Nie masz dostępu do dokumentacji tej lekcji.")
    if not can_correct_lesson_official_entry(membership, lesson):
        raise PermissionDenied("Nie masz uprawnień do rozpatrzenia korekty tego wpisu.")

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
        raise ValidationError("Tę korektę już rozpatrzono.")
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
            # Always included: only the approved `practiceUnits` branch sets
            # it, so every other path saves back the `None` it already was.
            "practice_done_synced_at",
            "updated_at",
        ]
    )
    return amendment


def _apply_practice_units_correction(official_entry, *, delta):
    """Move `practice_done` by exactly what a `practiceUnits` amendment changed.

    Signed, like the credit and reversal paths, rather than recomputed from
    every lesson. No upper clamp: hours raised above the course's plan should
    stay visible. A `None` enrollment means nothing was credited at completion,
    so there is no counter to move.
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

    The date follows the start, which is how the entry is written in the first
    place (`lesson_date` comes from `localtime(starts_at).date()` at
    completion). So a corrected `startedAt` recomputes the date, and a corrected
    `lessonDate` on its own carries both times onto that day with their time of
    day and the recorded span intact.

    Without this, a correction moving a drive across midnight left the entry
    claiming two things at once: one day in `lesson_date` and another in
    `started_at`.

    The times are rebuilt from the local wall clock rather than shifted by whole
    days, because a day is not always 24 hours: adding one across a daylight
    saving change moves the lesson an hour off the time the instructor wrote.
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

    The entry is the official one, so the lesson may not contradict it about
    when the drive happened. `practice_units` is deliberately left alone: the
    counter and the register are allowed to differ there, and that difference
    has its own row.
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
        raise ValidationError("Nieobsługiwane pole korekty.")

    model_field, _field_label = LESSON_ENTRY_AMENDMENT_FIELDS[amendment.field_name]
    current_value = getattr(official_entry, model_field)
    if _hash_old_value(current_value) != amendment.old_value_hash:
        raise ValidationError(
            "Nie można zatwierdzić korekty, bo aktualna wartość pola "
            "zmieniła się po jej zgłoszeniu."
        )

    parsed_value = _parse_amendment_value(amendment.field_name, amendment.new_value)
    setattr(official_entry, model_field, parsed_value)
    update_fields = {model_field, "updated_by", "updated_at"}
    _reconcile_entry_day(official_entry, amendment.field_name, update_fields)
    if amendment.field_name in {"startedAt", "endedAt"}:
        official_entry.duration_minutes = _get_duration_minutes_from_times(
            official_entry.started_at,
            official_entry.ended_at,
        )
    official_entry.updated_by = resolved_by
    try:
        official_entry.full_clean()
    except DjangoValidationError as exc:
        raise ValidationError(exc.message_dict or exc.messages) from exc

    if amendment.field_name in {"startedAt", "endedAt"}:
        update_fields.add("duration_minutes")
    official_entry.save(update_fields=[*update_fields])

    if amendment.field_name in {"startedAt", "endedAt", "lessonDate"}:
        _follow_entry_with_the_lesson(lesson, official_entry)

    if amendment.field_name == "practiceUnits":
        _apply_practice_units_correction(official_entry, delta=parsed_value - current_value)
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
    # § 11 caps a learner's practical hours per day, and planning
    # refuses a lesson that would break it. A correction is not planning: it
    # documents a drive that already happened, so refusing it would leave the
    # school either with a record book it knows to be wrong or with one it
    # knowingly falsified. The owner's ruling (2026-09-07) is that the
    # correction goes through and leaves a trace, so that raising the hours
    # here cannot quietly become the way around the planning limit.
    if amendment.field_name in DAILY_LIMIT_SENSITIVE_FIELDS:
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


def _release_lesson_completion_credit(lesson):
    """Hand back whatever `complete()` credited, locked.

    A balance-sourced lesson releases units on the balance, an
    enrollment-sourced one releases `practice_done`, and the
    `driving_lesson_single_source` constraint keeps the branches exclusive.

    ponytail: a balance-sourced lesson may also have credited a matched
    enrollment, and this releases only the balance half. Correcting the status
    of a matched package lesson therefore leaves that credit in place.
    """
    if lesson.driving_hour_balance_id:
        balance = (
            DrivingHourBalance.objects.select_for_update()
            .select_related("service_order")
            .get(pk=lesson.driving_hour_balance_id)
        )
        balance.release_units(lesson.practice_units)
    elif lesson.enrollment_id:
        # Re-point at a freshly locked row rather than the one
        # `get_lesson_for_documentation_write`'s `select_related` cached,
        # so `release_enrollment_progress` saves under this transaction's
        # lock, not a read from before it (the original `complete()` path
        # has no such lock; new code should not repeat that gap).
        lesson.enrollment = CourseEnrollment.objects.select_for_update(of=("self",)).get(
            pk=lesson.enrollment_id,
        )
        lesson.release_enrollment_progress()


def _approve_lesson_status_amendment(*, lesson, amendment, membership, data, resolved_by):
    if _hash_old_value(lesson.status) != amendment.old_value_hash:
        raise ValidationError(
            "Nie można zatwierdzić korekty, bo aktualna wartość pola "
            "zmieniła się po jej zgłoszeniu."
        )
    new_status = amendment.new_value
    if new_status not in get_lesson_status_amendment_options(lesson.status):
        raise ValidationError("Status tej lekcji nie jest już korygowalny do tej wartości.")
    assert_enrollment_open(lesson.enrollment)

    if lesson.status != DrivingLessonStatus.COMPLETED:
        # PR2 adds the reverse direction (cancelled/no-show -> completed),
        # which needs an official entry to be created at approval time
        # rather than assumed to exist.
        raise ValidationError("Ten kierunek korekty statusu nie jest jeszcze obsługiwany.")

    now = timezone.now()
    try:
        _release_lesson_completion_credit(lesson)
    except DjangoValidationError as exc:
        raise ValidationError(exc.messages) from exc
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
