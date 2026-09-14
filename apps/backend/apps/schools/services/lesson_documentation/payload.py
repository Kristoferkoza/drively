from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from ...models import (
    DrivingLesson,
    DrivingLessonStatus,
    LessonEntryAmendment,
    LessonOfficialEntry,
)
from ...presenters.users import get_user_display_name
from .access import (
    can_correct_lesson_official_entry,
    can_edit_lesson_official_entry,
    can_edit_lesson_teaching_note,
    can_export_lesson_official_entry,
    can_lock_lesson_official_entry,
    can_sign_lesson_official_entry,
    can_view_lesson_documentation,
    can_view_lesson_teaching_note,
)
from .completion import ensure_lesson_completion_documentation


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
        raise PermissionDenied(
            "Nie masz dostępu do dokumentacji tej lekcji.", code="documentation_forbidden"
        )
    if not can_export_lesson_official_entry(membership, lesson):
        raise PermissionDenied(
            "Nie masz uprawnień do eksportu dokumentacji tej lekcji.", code="export_forbidden"
        )
    if lesson.status != DrivingLessonStatus.COMPLETED:
        raise ValidationError(
            "Eksportować można tylko dokumentację zakończonej lekcji.", code="lesson_not_completed"
        )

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
            "lockedByName": (
                get_user_display_name(official_entry.locked_by)
                if official_entry.locked_by_id
                else ""
            ),
        },
        "amendments": amendments,
        "auditMetadata": {
            "containsTeachingNotes": False,
            "containsPrivateNotes": False,
            "amendmentCount": len(amendments),
            "source": "lesson_documentation_export",
        },
    }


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
