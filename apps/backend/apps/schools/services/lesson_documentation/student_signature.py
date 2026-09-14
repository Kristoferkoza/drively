"""The learner's own signature on the card of a lesson they took.

Split from the staff path because §6 ust. 7 accepts an identifier and password issued in this system as the trainee's signature, and a staff session is not that, so ``SESSION_CONFIRMATION`` is produced only here.
"""

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from ...models import (
    DrivingLesson,
    DrivingLessonStatus,
    LessonDocumentationAuditAction,
    LessonOfficialEntry,
    LessonSignatureMethod,
)
from ..student_lesson_booking import get_user_active_course_or_404
from .audit import record_lesson_documentation_audit_event
from .entry_state import (
    _require_official_entry_not_locked,
    _require_official_entry_ready_to_sign,
    _update_entry_status_after_signature,
)


def get_student_lesson_cards_awaiting_signature(*, student_user, course_uuid):
    """Cards of this course that are the learner's turn to sign.

    Gated on the instructor's signature, which already implies a complete entry, so the list never offers a card that would answer 400.
    """

    enrollment = get_user_active_course_or_404(student_user, course_uuid)
    return LessonOfficialEntry.objects.select_related("lesson").filter(
        lesson__enrollment=enrollment,
        lesson__status=DrivingLessonStatus.COMPLETED,
        instructor_signed_at__isnull=False,
        student_signed_at__isnull=True,
    )[:50]


@transaction.atomic
def sign_lesson_official_entry_as_student(*, student_user, course_uuid, lesson_uuid):
    enrollment = get_user_active_course_or_404(student_user, course_uuid)
    lesson = get_object_or_404(
        DrivingLesson.objects.select_related("school", "category"),
        uuid=lesson_uuid,
        enrollment=enrollment,
    )
    if lesson.status != DrivingLessonStatus.COMPLETED:
        raise ValidationError(
            "Podpisać można tylko kartę zakończonej jazdy.", code="lesson_not_completed"
        )

    official_entry = LessonOfficialEntry.objects.select_for_update().filter(lesson=lesson).first()
    if official_entry is None:
        raise ValidationError(
            "Karta tej jazdy nie została jeszcze wystawiona przez szkołę.", code="card_not_issued"
        )

    _require_official_entry_not_locked(official_entry)
    _require_official_entry_ready_to_sign(official_entry)
    if official_entry.student_signed_at is not None:
        raise ValidationError("Ta karta jest już podpisana.", code="card_already_signed")

    official_entry.student_signed_at = timezone.now()
    official_entry.student_signature_method = LessonSignatureMethod.SESSION_CONFIRMATION
    official_entry.updated_by = student_user
    update_fields = {"student_signed_at", "student_signature_method", "updated_by"}
    _update_entry_status_after_signature(official_entry, update_fields)
    official_entry.save(update_fields=[*update_fields, "updated_at"])

    # No membership: the actor is the learner, and the column exists for staff.
    record_lesson_documentation_audit_event(
        action=LessonDocumentationAuditAction.STUDENT_SIGNATURE_CONFIRMED,
        membership=None,
        lesson=lesson,
        actor=student_user,
        official_entry=official_entry,
        metadata={
            "signedByStudent": True,
            "signatureMethod": LessonSignatureMethod.SESSION_CONFIRMATION,
        },
    )
    return official_entry
