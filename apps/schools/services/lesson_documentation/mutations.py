from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from ...models import (
    DrivingLesson,
    DrivingLessonStatus,
    LessonDocumentationAuditAction,
    LessonOfficialEntry,
    LessonTeachingNote,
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
from .payload import _refresh_lesson_documentation_payload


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
