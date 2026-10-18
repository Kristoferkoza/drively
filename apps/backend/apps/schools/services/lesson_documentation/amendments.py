import hashlib
from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_date, parse_datetime
from rest_framework.exceptions import PermissionDenied, ValidationError

from ...models import (
    DrivingLesson,
    DrivingLessonStatus,
    LessonDocumentationAuditAction,
    LessonEntryAmendment,
    LessonEntryAmendmentStatus,
    LessonOfficialEntry,
)
from ..course_closure import assert_enrollment_open
from .access import can_correct_lesson_official_entry
from .audit import record_lesson_documentation_audit_event
from .completion import ensure_lesson_completion_documentation
from .entry_state import _is_official_entry_frozen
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

    Narrowed by the lesson when there is one, so the form never offers a correction the write would refuse; without one the locked service call checks instead.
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

    The lesson travels back so the view can list this lesson's `status` corrections without a second lookup and a second permission check.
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
        raise PermissionDenied(
            "Nie masz dostępu do korekt dokumentacji tej lekcji.", code="amendments_forbidden"
        )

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
    if not can_correct_lesson_official_entry(membership, lesson):
        raise PermissionDenied(
            "Nie masz uprawnień do zgłoszenia korekty tego wpisu.",
            code="amendment_request_forbidden",
        )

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
        raise ValidationError(
            "Korektę można zgłosić tylko dla zakończonej lekcji.", code="lesson_not_completed"
        )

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
    # The enrolment the hours belong to, which for a package lesson is the
    # matched one. A closed course's entry is frozen: nothing reads the counter.
    assert_enrollment_open(official_entry.enrollment)
    if not _is_official_entry_frozen(official_entry):
        raise ValidationError(
            "Ten wpis nie jest jeszcze podpisany ani zablokowany. Użyj zwykłej edycji.",
            code="entry_not_locked",
        )

    api_field = data["fieldName"]
    model_field, field_label = LESSON_ENTRY_AMENDMENT_FIELDS[api_field]
    if LessonEntryAmendment.objects.filter(
        official_entry=official_entry,
        field_name=api_field,
        status=LessonEntryAmendmentStatus.PENDING,
    ).exists():
        raise ValidationError(
            {"fieldName": "Istnieje już oczekująca korekta tego pola."},
            code="amendment_already_pending",
        )

    return _create_pending_amendment(
        lesson=lesson,
        official_entry=official_entry,
        teaching_note=teaching_note,
        membership=membership,
        requested_by=requested_by,
        field_name=api_field,
        field_label=field_label,
        old_value=getattr(official_entry, model_field),
        new_value=data["newValue"].strip(),
        reason=data["reason"],
    )


def _create_pending_amendment(
    *,
    lesson,
    official_entry,
    teaching_note,
    membership,
    requested_by,
    field_name,
    field_label,
    old_value,
    new_value,
    reason,
):
    amendment = LessonEntryAmendment.objects.create(
        official_entry=official_entry,
        school=lesson.school,
        lesson=lesson,
        membership=membership,
        requested_by=requested_by,
        status=LessonEntryAmendmentStatus.PENDING,
        field_name=field_name,
        field_label=field_label,
        old_value_hash=_hash_old_value(old_value),
        new_value=new_value,
        reason=reason.strip(),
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
            "fieldName": field_name,
            "source": "documentation_amendment",
        },
    )
    return amendment


def refuse_while_another_amendment_pends(lesson, *, amendment=None):
    """A status correction releases the hours the entry holds, so no other correction may still be moving them."""
    pending = LessonEntryAmendment.objects.filter(
        lesson=lesson, status=LessonEntryAmendmentStatus.PENDING
    )
    if amendment is not None:
        pending = pending.exclude(pk=amendment.pk)
    if pending.exists():
        raise ValidationError(
            "Najpierw rozpatrz pozostałe oczekujące korekty tej jazdy.",
            code="other_amendment_pending",
        )


def _request_lesson_status_amendment(*, lesson, data, requested_by, membership):
    options = get_lesson_status_amendment_options(lesson.status)
    if not options:
        raise ValidationError(
            "Status tej lekcji nie jest korygowalny.", code="status_not_amendable"
        )
    assert_enrollment_open(lesson.enrollment)

    new_status = data["newValue"].strip()
    if new_status not in options:
        raise ValidationError(
            {"newValue": "Nieprawidłowy docelowy status lekcji."}, code="invalid_target_status"
        )
    if LessonEntryAmendment.objects.filter(
        lesson=lesson,
        field_name="status",
        status=LessonEntryAmendmentStatus.PENDING,
    ).exists():
        raise ValidationError(
            {"fieldName": "Istnieje już oczekująca korekta tego pola."},
            code="amendment_already_pending",
        )
    refuse_while_another_amendment_pends(lesson)

    # The entry always exists for a COMPLETED lesson (`complete_school_driving_lesson`
    # creates it immediately), but calling this rather than assuming keeps the
    # same guarantee the other fields rely on.
    official_entry, teaching_note = ensure_lesson_completion_documentation(
        lesson=lesson,
        created_by=requested_by,
    )
    return _create_pending_amendment(
        lesson=lesson,
        official_entry=official_entry,
        teaching_note=teaching_note,
        membership=membership,
        requested_by=requested_by,
        field_name="status",
        field_label="Status lekcji",
        old_value=lesson.status,
        new_value=new_status,
        reason=data["reason"],
    )


def _parse_amendment_value(api_field, raw_value):
    value = (raw_value or "").strip()
    if api_field == "lessonDate":
        parsed = parse_date(value)
        if parsed is None:
            raise ValidationError(
                {"newValue": "Podaj poprawną datę w formacie ISO."}, code="invalid_date"
            )
        return parsed
    if api_field in {"startedAt", "endedAt"}:
        parsed = parse_datetime(value)
        if parsed is None:
            raise ValidationError(
                {"newValue": "Podaj poprawną datę i godzinę w formacie ISO."},
                code="invalid_datetime",
            )
        if timezone.is_naive(parsed):
            parsed = timezone.make_aware(parsed, timezone.get_current_timezone())
        return parsed
    if api_field == "durationMinutes":
        try:
            parsed = int(value)
        except (TypeError, ValueError) as exc:
            raise ValidationError(
                {"newValue": "Podaj poprawną liczbę minut."}, code="invalid_minutes"
            ) from exc
        if parsed < 1 or parsed > 600:
            raise ValidationError(
                {"newValue": "Czas trwania musi mieścić się w zakresie 1-600 minut."},
                code="duration_out_of_range",
            )
        return parsed
    if api_field in {"practiceUnits", "kilometers"}:
        try:
            parsed = Decimal(value.replace(",", "."))
        except (AttributeError, InvalidOperation) as exc:
            raise ValidationError(
                {"newValue": "Podaj poprawną wartość liczbową."}, code="invalid_number"
            ) from exc
        if api_field == "practiceUnits" and (parsed < Decimal("0.25") or parsed > Decimal("10.00")):
            raise ValidationError(
                {"newValue": ("Jednostki praktyczne muszą mieścić się w zakresie 0.25-10.00.")},
                code="practice_units_out_of_range",
            )
        if api_field == "kilometers" and (parsed < Decimal("0.0") or parsed > Decimal("1000.0")):
            raise ValidationError(
                {"newValue": "Kilometry muszą mieścić się w zakresie 0.0-1000.0."},
                code="kilometers_out_of_range",
            )
        return parsed
    return value
