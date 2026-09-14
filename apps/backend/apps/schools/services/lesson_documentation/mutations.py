from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from ...models import (
    DrivingLessonStatus,
    LessonDocumentationAuditAction,
    LessonOfficialEntry,
    LessonSignatureMethod,
    LessonTeachingNote,
)
from ..lesson_daily_limit import (
    DAILY_LIMIT_SENSITIVE_FIELDS,
    describe_documented_daily_practice_excess,
)
from .access import (
    can_edit_lesson_official_entry,
    can_edit_lesson_teaching_note,
    can_lock_lesson_official_entry,
    can_sign_lesson_official_entry,
    can_view_lesson_documentation,
)
from .audit import record_lesson_documentation_audit_event
from .completion import ensure_lesson_completion_documentation
from .entry_state import (
    _require_official_entry_not_locked,
    _require_official_entry_ready_to_sign,
    _update_entry_status_after_signature,
    _update_official_entry,
    _update_teaching_note,
)
from .lookup import get_lesson_for_documentation_write
from .payload import _refresh_lesson_documentation_payload


@transaction.atomic
def update_lesson_documentation(*, membership, lesson_uuid, data, updated_by):
    lesson = get_lesson_for_documentation_write(membership=membership, lesson_uuid=lesson_uuid)

    if not can_view_lesson_documentation(membership, lesson):
        raise PermissionDenied(
            "Nie masz dostępu do dokumentacji tej lekcji.", code="documentation_forbidden"
        )

    if lesson.status != DrivingLessonStatus.COMPLETED:
        raise ValidationError(
            "Dokumentację można edytować tylko dla zakończonej lekcji.", code="lesson_not_completed"
        )

    official_entry, teaching_note = ensure_lesson_completion_documentation(
        lesson=lesson,
        created_by=updated_by,
    )
    official_entry = LessonOfficialEntry.objects.select_for_update().get(pk=official_entry.pk)
    teaching_note = LessonTeachingNote.objects.select_for_update().get(pk=teaching_note.pk)

    if "officialEntry" in data:
        if not can_edit_lesson_official_entry(membership, lesson):
            raise PermissionDenied(
                "Nie masz uprawnień do edycji oficjalnego wpisu lekcji.",
                code="official_entry_edit_forbidden",
            )
        _update_official_entry(official_entry, data["officialEntry"], updated_by=updated_by)
        metadata = {"fields": sorted(data["officialEntry"].keys())}
        # The same trace a correction leaves: before signing, raising a drive
        # from three hours to four is one PATCH nobody approves. The write
        # documents a drive that happened, so the day it lands on is recorded.
        if DAILY_LIMIT_SENSITIVE_FIELDS & data["officialEntry"].keys():
            excess = describe_documented_daily_practice_excess(official_entry)
            if excess is not None:
                metadata.update(excess)
        record_lesson_documentation_audit_event(
            action=LessonDocumentationAuditAction.OFFICIAL_ENTRY_UPDATED,
            membership=membership,
            lesson=lesson,
            actor=updated_by,
            official_entry=official_entry,
            teaching_note=teaching_note,
            metadata=metadata,
        )

    if "teachingNote" in data:
        if not can_edit_lesson_teaching_note(membership, lesson):
            raise PermissionDenied(
                "Nie masz uprawnień do edycji notatki instruktorskiej.",
                code="teaching_note_edit_forbidden",
            )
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
    lesson = get_lesson_for_documentation_write(membership=membership, lesson_uuid=lesson_uuid)

    if not can_view_lesson_documentation(membership, lesson):
        raise PermissionDenied(
            "Nie masz dostępu do dokumentacji tej lekcji.", code="documentation_forbidden"
        )
    if not can_sign_lesson_official_entry(membership, lesson):
        raise PermissionDenied(
            "Nie masz uprawnień do podpisania tego wpisu.", code="signature_forbidden"
        )
    if lesson.status != DrivingLessonStatus.COMPLETED:
        raise ValidationError(
            "Podpisać można tylko dokumentację zakończonej lekcji.", code="lesson_not_completed"
        )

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
    lesson = get_lesson_for_documentation_write(membership=membership, lesson_uuid=lesson_uuid)

    if not can_view_lesson_documentation(membership, lesson):
        raise PermissionDenied(
            "Nie masz dostępu do dokumentacji tej lekcji.", code="documentation_forbidden"
        )
    if not can_sign_lesson_official_entry(membership, lesson):
        raise PermissionDenied(
            "Nie masz uprawnień do potwierdzenia podpisu kursanta.",
            code="student_signature_confirmation_forbidden",
        )
    # A staff session is not the learner's identifier and password, so this path
    # records a paper signature and nothing else. The in-system signature comes
    # from lesson_documentation.student_signature, where the actor is the learner.
    if signature_method != LessonSignatureMethod.PAPER:
        raise ValidationError(
            "Pracownik odnotowuje wyłącznie podpis papierowy kursanta. "
            "Podpis w systemie kursant składa sam, zalogowany na swoje konto.",
            code="paper_signature_only",
        )
    if lesson.status != DrivingLessonStatus.COMPLETED:
        raise ValidationError(
            "Potwierdzić można tylko dokumentację zakończonej lekcji.", code="lesson_not_completed"
        )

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
    lesson = get_lesson_for_documentation_write(membership=membership, lesson_uuid=lesson_uuid)

    if not can_view_lesson_documentation(membership, lesson):
        raise PermissionDenied(
            "Nie masz dostępu do dokumentacji tej lekcji.", code="documentation_forbidden"
        )
    if not can_lock_lesson_official_entry(membership, lesson):
        raise PermissionDenied(
            "Nie masz uprawnień do zablokowania tego wpisu.", code="lock_forbidden"
        )
    if lesson.status != DrivingLessonStatus.COMPLETED:
        raise ValidationError(
            "Zablokować można tylko dokumentację zakończonej lekcji.", code="lesson_not_completed"
        )

    official_entry, _teaching_note = ensure_lesson_completion_documentation(
        lesson=lesson,
        created_by=locked_by,
    )
    official_entry = LessonOfficialEntry.objects.select_for_update().get(pk=official_entry.pk)
    _require_official_entry_ready_to_sign(official_entry)
    if not official_entry.instructor_signed_at or not official_entry.student_signed_at:
        raise ValidationError(
            "Wpis oficjalny można zablokować dopiero po podpisie instruktora i kursanta.",
            code="signatures_missing",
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
