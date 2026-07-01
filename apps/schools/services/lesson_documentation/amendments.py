import hashlib
from decimal import Decimal, InvalidOperation

from django.core.exceptions import ValidationError as DjangoValidationError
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
from .access import can_correct_lesson_official_entry, can_view_lesson_documentation
from .audit import record_lesson_documentation_audit_event
from .completion import ensure_lesson_completion_documentation
from .entry_state import _is_official_entry_frozen
from .extractors import _get_duration_minutes_from_times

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
}


def get_lesson_entry_amendment_fields():
    return LESSON_ENTRY_AMENDMENT_FIELDS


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

    return (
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


@transaction.atomic
def request_lesson_entry_amendment(*, membership, lesson_uuid, data, requested_by):
    lesson = get_object_or_404(
        DrivingLesson.objects.select_for_update(of=("self",))
        .select_related(
            "category",
            "enrollment",
            "enrollment__user",
            "school",
            "instructor",
            "instructor__user",
            "vehicle",
        )
        .filter(school=membership.school),
        uuid=lesson_uuid,
    )

    if not can_view_lesson_documentation(membership, lesson):
        raise PermissionDenied("Nie masz dostępu do dokumentacji tej lekcji.")
    if not can_correct_lesson_official_entry(membership, lesson):
        raise PermissionDenied("Nie masz uprawnień do zgłoszenia korekty tego wpisu.")
    if lesson.status != DrivingLessonStatus.COMPLETED:
        raise ValidationError("Korektę można zgłosić tylko dla zakończonej lekcji.")

    official_entry, teaching_note = ensure_lesson_completion_documentation(
        lesson=lesson,
        created_by=requested_by,
    )
    official_entry = LessonOfficialEntry.objects.select_for_update().get(pk=official_entry.pk)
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
    lesson = get_object_or_404(
        DrivingLesson.objects.select_for_update(of=("self",))
        .select_related(
            "category",
            "enrollment",
            "enrollment__user",
            "school",
            "instructor",
            "instructor__user",
            "vehicle",
        )
        .filter(school=membership.school),
        uuid=lesson_uuid,
    )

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
            "updated_at",
        ]
    )
    return amendment


@transaction.atomic
def approve_lesson_entry_amendment(*, membership, lesson_uuid, amendment_uuid, data, resolved_by):
    lesson, amendment = _get_lesson_entry_amendment_for_resolution(
        membership=membership,
        lesson_uuid=lesson_uuid,
        amendment_uuid=amendment_uuid,
    )
    official_entry = LessonOfficialEntry.objects.select_for_update().get(
        pk=amendment.official_entry_id
    )
    if amendment.field_name not in LESSON_ENTRY_AMENDMENT_FIELDS:
        raise ValidationError("Nieobsługiwane pole korekty.")

    model_field, _field_label = LESSON_ENTRY_AMENDMENT_FIELDS[amendment.field_name]
    current_value = getattr(official_entry, model_field)
    if _hash_old_value(current_value) != amendment.old_value_hash:
        raise ValidationError(
            (
                "Nie można zatwierdzić korekty, bo aktualna wartość pola "
                "zmieniła się po jej zgłoszeniu."
            )
        )

    parsed_value = _parse_amendment_value(amendment.field_name, amendment.new_value)
    setattr(official_entry, model_field, parsed_value)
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

    update_fields = {model_field, "updated_by", "updated_at"}
    if amendment.field_name in {"startedAt", "endedAt"}:
        update_fields.add("duration_minutes")
    official_entry.save(update_fields=[*update_fields])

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
        official_entry=official_entry,
        metadata={
            "amendmentUuid": str(amendment.uuid),
            "fieldName": amendment.field_name,
            "source": "documentation_amendment",
        },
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
