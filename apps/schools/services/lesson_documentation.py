import hashlib
from decimal import Decimal, InvalidOperation

from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.utils.dateparse import parse_date, parse_datetime
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from ..models import (
    DrivingLesson,
    DrivingLessonStatus,
    LessonDocumentationAuditAction,
    LessonDocumentationAuditLog,
    LessonEntryAmendment,
    LessonEntryAmendmentStatus,
    LessonOfficialEntry,
    LessonOfficialEntryStatus,
    LessonTeachingNote,
    LessonTeachingNoteVisibility,
)
from ..permissions import has_school_permission
from ..presenters.users import get_user_display_name


def _get_student_snapshot(lesson):
    student = lesson.get_student()
    if student is None:
        return ""
    return get_user_display_name(student)


def _get_instructor_name(lesson):
    if lesson.instructor_id:
        return get_user_display_name(lesson.instructor.user)
    if lesson.enrollment_id:
        return lesson.enrollment.instructor_name or ""
    return ""


def _get_instructor_record_number(lesson):
    if not lesson.instructor_id:
        return ""
    return lesson.instructor.instructor_record_number or ""


def _get_vehicle_registration(lesson):
    if not lesson.vehicle_id:
        return ""
    return lesson.vehicle.registration_number or ""


def _get_duration_minutes(lesson) -> int:
    duration = lesson.ends_at - lesson.starts_at
    return max(1, int(duration.total_seconds() // 60))


def _get_duration_minutes_from_times(started_at, ended_at) -> int:
    duration = ended_at - started_at
    return max(1, int(duration.total_seconds() // 60))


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


def can_view_lesson_documentation(membership, lesson) -> bool:
    """Return whether a staff member may open official docs for this lesson.

    Teaching permissions are scoped to the instructor's own lessons. A broad
    documentation permission without teaching permission is intended for office
    roles that can read official entries across the school.
    """

    if has_school_permission(membership, "canManageLessons"):
        return True

    if has_school_permission(membership, "canTeachLessons"):
        return bool(lesson.instructor_id and lesson.instructor_id == membership.id)

    return bool(has_school_permission(membership, "canViewLessonDocumentation"))


def can_view_lesson_teaching_note(membership, lesson) -> bool:
    """Return whether a staff member may see internal teaching notes."""

    if has_school_permission(membership, "canManageLessons"):
        return True
    if has_school_permission(membership, "canViewTeachingNotes") and not has_school_permission(
        membership,
        "canTeachLessons",
    ):
        return True
    return bool(
        lesson.instructor_id
        and lesson.instructor_id == membership.id
        and (
            has_school_permission(membership, "canTeachLessons")
            or has_school_permission(membership, "canViewTeachingNotes")
        )
    )


def can_edit_lesson_official_entry(membership, lesson) -> bool:
    """Return whether membership may edit formal documentation fields.

    Instructors are always scoped to their own lessons. Office roles without
    teaching permissions can edit formal entries only when the explicit edit
    permission is enabled.
    """

    if has_school_permission(membership, "canManageLessons"):
        return True

    if has_school_permission(membership, "canTeachLessons"):
        return bool(
            lesson.instructor_id
            and lesson.instructor_id == membership.id
            and (
                has_school_permission(membership, "canEditLessonDocumentation")
                or has_school_permission(membership, "canSignLessonDocumentation")
            )
        )

    return bool(has_school_permission(membership, "canEditLessonDocumentation"))


def can_edit_lesson_teaching_note(membership, lesson) -> bool:
    if has_school_permission(membership, "canManageLessons"):
        return True
    if has_school_permission(membership, "canEditTeachingNotes") and not has_school_permission(
        membership,
        "canTeachLessons",
    ):
        return True
    return bool(
        lesson.instructor_id
        and lesson.instructor_id == membership.id
        and (
            has_school_permission(membership, "canTeachLessons")
            or has_school_permission(membership, "canEditTeachingNotes")
        )
    )


def can_sign_lesson_official_entry(membership, lesson) -> bool:
    if has_school_permission(membership, "canManageLessons"):
        return True
    return bool(
        lesson.instructor_id
        and lesson.instructor_id == membership.id
        and (
            has_school_permission(membership, "canTeachLessons")
            or has_school_permission(membership, "canSignLessonDocumentation")
        )
    )


def can_correct_lesson_official_entry(membership, lesson) -> bool:
    if has_school_permission(membership, "canManageLessons"):
        return True
    if not has_school_permission(membership, "canCorrectLessonDocumentation"):
        return False
    if has_school_permission(membership, "canTeachLessons"):
        return bool(lesson.instructor_id and lesson.instructor_id == membership.id)
    return True


def can_export_lesson_official_entry(membership, lesson=None) -> bool:
    if has_school_permission(membership, "canManageLessons"):
        return True
    if not has_school_permission(membership, "canExportLessonDocumentation"):
        return False
    if lesson is not None and has_school_permission(membership, "canTeachLessons"):
        return bool(lesson.instructor_id and lesson.instructor_id == membership.id)
    return True


def can_view_lesson_documentation_audit_log(membership, lesson) -> bool:
    if has_school_permission(membership, "canManageLessons"):
        return True
    if not has_school_permission(membership, "canViewLessonDocumentationAuditLog"):
        return False
    if has_school_permission(membership, "canTeachLessons"):
        return bool(lesson.instructor_id and lesson.instructor_id == membership.id)
    return True


def record_lesson_documentation_audit_event(
    *,
    action,
    membership,
    lesson,
    actor,
    official_entry=None,
    teaching_note=None,
    metadata=None,
    ip_address=None,
    user_agent="",
):
    """Persist a metadata-only documentation audit event.

    Do not pass full note contents, student contact data, PKK, PESEL or other
    sensitive values in metadata. Store field names and workflow facts only.
    """

    return LessonDocumentationAuditLog.objects.create(
        school=lesson.school,
        lesson=lesson,
        official_entry=official_entry,
        teaching_note=teaching_note,
        membership=membership,
        actor=actor,
        action=action,
        metadata=metadata or {},
        ip_address=ip_address or None,
        user_agent=(user_agent or "")[:512],
    )


def get_lesson_documentation_audit_log_queryset(*, membership, lesson_uuid):
    lesson = get_object_or_404(
        DrivingLesson.objects.select_related(
            "school",
            "instructor",
            "official_entry",
            "teaching_note",
        ).filter(school=membership.school),
        uuid=lesson_uuid,
    )
    if not can_view_lesson_documentation_audit_log(membership, lesson):
        raise PermissionDenied("Nie masz dostępu do audytu dokumentacji tej lekcji.")

    return (
        LessonDocumentationAuditLog.objects.select_related(
            "actor",
            "membership",
            "lesson",
            "official_entry",
            "teaching_note",
        )
        .filter(school=membership.school, lesson=lesson)
        .order_by("-created_at", "-id")
    )


def build_lesson_documentation_export_payload(*, membership, lesson_uuid, exported_by):
    lesson = get_object_or_404(
        DrivingLesson.objects.select_related(
            "category",
            "enrollment",
            "enrollment__user",
            "school",
            "instructor",
            "instructor__user",
            "vehicle",
            "official_entry",
            "official_entry__locked_by",
        ).filter(school=membership.school),
        uuid=lesson_uuid,
    )

    if not can_view_lesson_documentation(membership, lesson):
        raise PermissionDenied("Nie masz dostępu do dokumentacji tej lekcji.")
    if not can_export_lesson_official_entry(membership, lesson):
        raise PermissionDenied("Nie masz uprawnień do eksportu dokumentacji tej lekcji.")
    if lesson.status != DrivingLessonStatus.COMPLETED:
        raise ValidationError("Eksportować można tylko dokumentację zakończonej lekcji.")

    official_entry, _teaching_note = ensure_lesson_completion_documentation(
        lesson=lesson,
        created_by=exported_by,
    )
    official_entry = LessonOfficialEntry.objects.select_related("locked_by").get(
        pk=official_entry.pk
    )
    amendments = list(
        LessonEntryAmendment.objects.select_related(
            "requested_by",
            "resolved_by",
            "membership",
        )
        .filter(official_entry=official_entry)
        .order_by("created_at", "id")
    )
    school = lesson.school
    enrollment = lesson.enrollment if lesson.enrollment_id else None

    return {
        "generatedAt": timezone.now(),
        "exportedByName": get_user_display_name(exported_by) if exported_by else "",
        "exportFormat": "print_payload",
        "school": {
            "uuid": school.uuid,
            "name": school.name,
            "city": school.city,
            "street": school.street,
            "postalCode": school.postal_code,
            "registryNumber": school.registry_number,
            "registryAuthority": school.registry_authority,
        },
        "course": {
            "enrollmentUuid": enrollment.uuid if enrollment else None,
            "courseLabel": enrollment.course_label if enrollment else "",
            "category": enrollment.category if enrollment else official_entry.category_snapshot,
            "startedAt": enrollment.started_at if enrollment else None,
            "practiceDone": enrollment.practice_done if enrollment else None,
            "practiceRequired": enrollment.practice_required if enrollment else None,
        },
        "lesson": lesson,
        "officialEntry": official_entry,
        "signatures": {
            "instructorSignedAt": official_entry.instructor_signed_at,
            "instructorSignatureMethod": official_entry.instructor_signature_method,
            "studentSignedAt": official_entry.student_signed_at,
            "studentSignatureMethod": official_entry.student_signature_method,
            "lockedAt": official_entry.locked_at,
            "lockedByName": get_user_display_name(official_entry.locked_by)
            if official_entry.locked_by_id
            else "",
        },
        "amendments": amendments,
        "auditMetadata": {
            "containsTeachingNotes": False,
            "containsPrivateNotes": False,
            "amendmentCount": len(amendments),
            "source": "lesson_documentation_export",
        },
    }


def can_lock_lesson_official_entry(membership, lesson) -> bool:
    if has_school_permission(membership, "canManageLessons"):
        return True
    return bool(
        lesson.instructor_id
        and lesson.instructor_id == membership.id
        and has_school_permission(membership, "canSignLessonDocumentation")
    )


def build_lesson_documentation_payload(*, membership, lesson):
    can_view_note = can_view_lesson_teaching_note(membership, lesson)
    return {
        "lesson": lesson,
        "officialEntry": getattr(lesson, "official_entry", None),
        "teachingNote": getattr(lesson, "teaching_note", None) if can_view_note else None,
        "permissions": {
            "canViewTeachingNote": can_view_note,
            "canEditOfficialEntry": can_edit_lesson_official_entry(membership, lesson),
            "canEditTeachingNote": can_edit_lesson_teaching_note(membership, lesson),
            "canSignOfficialEntry": can_sign_lesson_official_entry(membership, lesson),
            "canLockOfficialEntry": can_lock_lesson_official_entry(membership, lesson),
            "canExportOfficialEntry": can_export_lesson_official_entry(membership, lesson),
            "canCorrectOfficialEntry": can_correct_lesson_official_entry(membership, lesson),
        },
    }


def _is_official_entry_frozen(entry) -> bool:
    return bool(
        entry.is_locked
        or entry.status in {LessonOfficialEntryStatus.SIGNED, LessonOfficialEntryStatus.LOCKED}
        or entry.instructor_signed_at
        or entry.student_signed_at
    )


def _require_official_entry_editable(entry):
    if _is_official_entry_frozen(entry):
        raise ValidationError(
            "Podpisanego albo zablokowanego wpisu oficjalnego nie można edytować."
        )


def _require_official_entry_not_locked(entry):
    if entry.is_locked:
        raise ValidationError("Zablokowanego wpisu oficjalnego nie można podpisywać.")


def _build_signature_readiness_errors(entry):
    errors = {}
    required_fields = {
        "studentNameSnapshot": entry.student_name_snapshot,
        "categorySnapshot": entry.category_snapshot,
        "vehicleRegistrationSnapshot": entry.vehicle_registration_snapshot,
        "instructorNameSnapshot": entry.instructor_name_snapshot,
        "instructorRecordNumberSnapshot": entry.instructor_record_number_snapshot,
        "lessonDate": entry.lesson_date,
        "startedAt": entry.started_at,
        "endedAt": entry.ended_at,
        "durationMinutes": entry.duration_minutes,
        "practiceUnits": entry.practice_units,
    }
    for api_field, value in required_fields.items():
        if value in (None, ""):
            errors[api_field] = ["To pole jest wymagane przed podpisaniem wpisu."]
    if entry.started_at and entry.ended_at and entry.ended_at <= entry.started_at:
        errors["endedAt"] = ["Godzina zakończenia musi być późniejsza od rozpoczęcia."]
    return errors


def _require_official_entry_ready_to_sign(entry):
    errors = _build_signature_readiness_errors(entry)
    if errors:
        raise ValidationError({"officialEntry": errors})


def _refresh_lesson_documentation_payload(membership, lesson):
    lesson = (
        DrivingLesson.objects.select_related(
            "category",
            "enrollment",
            "enrollment__user",
            "school",
            "instructor",
            "instructor__user",
            "vehicle",
            "official_entry",
            "official_entry__locked_by",
            "teaching_note",
            "teaching_note__created_by",
            "teaching_note__updated_by",
        )
        .filter(pk=lesson.pk)
        .get()
    )
    return build_lesson_documentation_payload(membership=membership, lesson=lesson)


def _update_entry_status_after_signature(entry, update_fields):
    if entry.instructor_signed_at and entry.student_signed_at:
        entry.status = LessonOfficialEntryStatus.SIGNED
        update_fields.add("status")
    elif entry.status == LessonOfficialEntryStatus.DRAFT:
        entry.status = LessonOfficialEntryStatus.COMPLETED
        update_fields.add("status")


def _set_if_present(instance, data, source, target, update_fields):
    if source in data:
        setattr(instance, target, data[source])
        update_fields.add(target)


def _update_official_entry(entry, data, *, updated_by):
    _require_official_entry_editable(entry)
    update_fields = {"updated_by"}

    _set_if_present(entry, data, "lessonDate", "lesson_date", update_fields)
    _set_if_present(entry, data, "startedAt", "started_at", update_fields)
    _set_if_present(entry, data, "endedAt", "ended_at", update_fields)
    _set_if_present(entry, data, "durationMinutes", "duration_minutes", update_fields)
    _set_if_present(entry, data, "practiceUnits", "practice_units", update_fields)
    _set_if_present(entry, data, "kilometers", "kilometers", update_fields)
    _set_if_present(entry, data, "officialTopic", "official_topic", update_fields)
    _set_if_present(
        entry,
        data,
        "vehicleRegistrationSnapshot",
        "vehicle_registration_snapshot",
        update_fields,
    )
    _set_if_present(
        entry,
        data,
        "instructorRecordNumberSnapshot",
        "instructor_record_number_snapshot",
        update_fields,
    )

    if "durationMinutes" not in data and {"started_at", "ended_at"} & update_fields:
        entry.duration_minutes = _get_duration_minutes_from_times(entry.started_at, entry.ended_at)
        update_fields.add("duration_minutes")

    entry.updated_by = updated_by
    try:
        entry.full_clean()
    except DjangoValidationError as exc:
        raise ValidationError(exc.message_dict or exc.messages) from exc
    entry.save(update_fields=[*update_fields, "updated_at"])
    return entry


def _update_teaching_note(note, data, *, updated_by):
    update_fields = {"updated_by"}

    _set_if_present(note, data, "visibility", "visibility", update_fields)
    _set_if_present(note, data, "programTopic", "program_topic", update_fields)
    _set_if_present(note, data, "routeSummary", "route_summary", update_fields)
    _set_if_present(note, data, "tasksPerformed", "tasks_performed", update_fields)
    _set_if_present(note, data, "mistakes", "mistakes", update_fields)
    _set_if_present(
        note,
        data,
        "instructorInterventions",
        "instructor_interventions",
        update_fields,
    )
    _set_if_present(note, data, "progressRating", "progress_rating", update_fields)
    _set_if_present(note, data, "nextLessonPlan", "next_lesson_plan", update_fields)
    _set_if_present(note, data, "privateNote", "private_note", update_fields)

    note.updated_by = updated_by
    try:
        note.full_clean()
    except DjangoValidationError as exc:
        raise ValidationError(exc.message_dict or exc.messages) from exc
    note.save(update_fields=[*update_fields, "updated_at"])
    return note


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
        if api_field == "practiceUnits" and (
            parsed < Decimal("0.25") or parsed > Decimal("10.00")
        ):
            raise ValidationError(
                {
                    "newValue": (
                        "Jednostki praktyczne muszą mieścić się w zakresie 0.25-10.00."
                    )
                }
            )
        if api_field == "kilometers" and (
            parsed < Decimal("0.0") or parsed > Decimal("1000.0")
        ):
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


@transaction.atomic
def update_lesson_documentation(*, membership, lesson_uuid, data, updated_by):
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

    if lesson.status != DrivingLessonStatus.COMPLETED:
        raise ValidationError("Dokumentację można edytować tylko dla zakończonej lekcji.")

    official_entry, teaching_note = ensure_lesson_completion_documentation(
        lesson=lesson,
        created_by=updated_by,
    )
    official_entry = LessonOfficialEntry.objects.select_for_update().get(pk=official_entry.pk)
    teaching_note = LessonTeachingNote.objects.select_for_update().get(pk=teaching_note.pk)

    if "officialEntry" in data:
        if not can_edit_lesson_official_entry(membership, lesson):
            raise PermissionDenied("Nie masz uprawnień do edycji oficjalnego wpisu lekcji.")
        _update_official_entry(official_entry, data["officialEntry"], updated_by=updated_by)
        record_lesson_documentation_audit_event(
            action=LessonDocumentationAuditAction.OFFICIAL_ENTRY_UPDATED,
            membership=membership,
            lesson=lesson,
            actor=updated_by,
            official_entry=official_entry,
            teaching_note=teaching_note,
            metadata={"fields": sorted(data["officialEntry"].keys())},
        )

    if "teachingNote" in data:
        if not can_edit_lesson_teaching_note(membership, lesson):
            raise PermissionDenied("Nie masz uprawnień do edycji notatki instruktorskiej.")
        _update_teaching_note(teaching_note, data["teachingNote"], updated_by=updated_by)
        record_lesson_documentation_audit_event(
            action=LessonDocumentationAuditAction.TEACHING_NOTE_UPDATED,
            membership=membership,
            lesson=lesson,
            actor=updated_by,
            official_entry=official_entry,
            teaching_note=teaching_note,
            metadata={"fields": sorted(data["teachingNote"].keys())},
        )

    return _refresh_lesson_documentation_payload(membership, lesson)


@transaction.atomic
def sign_lesson_official_entry_as_instructor(
    *, membership, lesson_uuid, signature_method, signed_by
):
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
    if not can_sign_lesson_official_entry(membership, lesson):
        raise PermissionDenied("Nie masz uprawnień do podpisania tego wpisu.")
    if lesson.status != DrivingLessonStatus.COMPLETED:
        raise ValidationError("Podpisać można tylko dokumentację zakończonej lekcji.")

    official_entry, _teaching_note = ensure_lesson_completion_documentation(
        lesson=lesson,
        created_by=signed_by,
    )
    official_entry = LessonOfficialEntry.objects.select_for_update().get(pk=official_entry.pk)
    _require_official_entry_not_locked(official_entry)
    _require_official_entry_ready_to_sign(official_entry)

    already_signed = official_entry.instructor_signed_at is not None
    update_fields = {"updated_by"}
    if official_entry.instructor_signed_at is None:
        official_entry.instructor_signed_at = timezone.now()
        official_entry.instructor_signature_method = signature_method
        update_fields.update({"instructor_signed_at", "instructor_signature_method"})
    elif not official_entry.instructor_signature_method:
        official_entry.instructor_signature_method = signature_method
        update_fields.add("instructor_signature_method")

    official_entry.updated_by = signed_by
    _update_entry_status_after_signature(official_entry, update_fields)
    official_entry.save(update_fields=[*update_fields, "updated_at"])
    record_lesson_documentation_audit_event(
        action=LessonDocumentationAuditAction.INSTRUCTOR_SIGNED,
        membership=membership,
        lesson=lesson,
        actor=signed_by,
        official_entry=official_entry,
        metadata={
            "alreadySigned": already_signed,
            "signatureMethod": signature_method,
        },
    )
    return _refresh_lesson_documentation_payload(membership, lesson)


@transaction.atomic
def confirm_lesson_official_entry_student_signature(
    *, membership, lesson_uuid, signature_method, confirmed_by
):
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
    if not can_sign_lesson_official_entry(membership, lesson):
        raise PermissionDenied("Nie masz uprawnień do potwierdzenia podpisu kursanta.")
    if lesson.status != DrivingLessonStatus.COMPLETED:
        raise ValidationError("Potwierdzić można tylko dokumentację zakończonej lekcji.")

    official_entry, _teaching_note = ensure_lesson_completion_documentation(
        lesson=lesson,
        created_by=confirmed_by,
    )
    official_entry = LessonOfficialEntry.objects.select_for_update().get(pk=official_entry.pk)
    _require_official_entry_not_locked(official_entry)
    _require_official_entry_ready_to_sign(official_entry)

    already_signed = official_entry.student_signed_at is not None
    update_fields = {"updated_by"}
    if official_entry.student_signed_at is None:
        official_entry.student_signed_at = timezone.now()
        official_entry.student_signature_method = signature_method
        update_fields.update({"student_signed_at", "student_signature_method"})
    elif not official_entry.student_signature_method:
        official_entry.student_signature_method = signature_method
        update_fields.add("student_signature_method")

    official_entry.updated_by = confirmed_by
    _update_entry_status_after_signature(official_entry, update_fields)
    official_entry.save(update_fields=[*update_fields, "updated_at"])
    record_lesson_documentation_audit_event(
        action=LessonDocumentationAuditAction.STUDENT_SIGNATURE_CONFIRMED,
        membership=membership,
        lesson=lesson,
        actor=confirmed_by,
        official_entry=official_entry,
        metadata={
            "alreadySigned": already_signed,
            "signatureMethod": signature_method,
        },
    )
    return _refresh_lesson_documentation_payload(membership, lesson)


@transaction.atomic
def lock_lesson_official_entry(*, membership, lesson_uuid, locked_by):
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
    if not can_lock_lesson_official_entry(membership, lesson):
        raise PermissionDenied("Nie masz uprawnień do zablokowania tego wpisu.")
    if lesson.status != DrivingLessonStatus.COMPLETED:
        raise ValidationError("Zablokować można tylko dokumentację zakończonej lekcji.")

    official_entry, _teaching_note = ensure_lesson_completion_documentation(
        lesson=lesson,
        created_by=locked_by,
    )
    official_entry = LessonOfficialEntry.objects.select_for_update().get(pk=official_entry.pk)
    _require_official_entry_ready_to_sign(official_entry)
    if not official_entry.instructor_signed_at or not official_entry.student_signed_at:
        raise ValidationError(
            "Wpis oficjalny można zablokować dopiero po podpisie instruktora i kursanta."
        )
    already_locked = official_entry.is_locked
    official_entry.lock(locked_by=locked_by)
    record_lesson_documentation_audit_event(
        action=LessonDocumentationAuditAction.LOCKED,
        membership=membership,
        lesson=lesson,
        actor=locked_by,
        official_entry=official_entry,
        metadata={"alreadyLocked": already_locked},
    )
    return _refresh_lesson_documentation_payload(membership, lesson)
