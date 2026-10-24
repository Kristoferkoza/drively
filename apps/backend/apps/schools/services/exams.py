from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.common.panel_urls import student_course_exams_url
from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

from ..models import CourseEnrollment, CourseExam, CourseExamKind, CourseExamStatus, CourseExamType
from ..presenters.exams import format_scheduled_at, get_exam_label_in_sentence
from ..selectors.exams import get_exam_examiners
from ..selectors.students import get_scoped_enrollment_ids
from .course_closure import assert_enrollment_open
from .readiness import sync_readiness_from_exam, sync_readiness_from_exams

# These refusals run after the serializer and the view's stale check: raised from `validate()`,
# DRF would key their `codes` by field and answer a stale write with 400 instead of 409.
KIND_REFUSALS = {
    CourseExamKind.STATE: (
        "Kursant może samodzielnie dodać tylko termin egzaminu WORD.",
        "state_only",
    ),
    CourseExamKind.INTERNAL: (
        "Pracownik szkoły może zarządzać tylko egzaminami wewnętrznymi.",
        "internal_only",
    ),
}


def _resolve_exam_enrollment(data, *, membership, enrollment):
    if enrollment is not None:
        return enrollment
    enrollment_uuid = data.get("enrollmentUuid")
    if enrollment_uuid is None:
        raise ValidationError(
            "Wybierz kursanta, którego dotyczy egzamin.", code="enrollment_required"
        )
    try:
        # The narrowing the exam list already applies, so read and write
        # scope agree: `exams:manage` sits on branch-scoped members too, and
        # school alone let them reassign an exam outside their own scope.
        return CourseEnrollment.objects.select_related("user", "school", "course_offer").get(
            school=membership.school,
            pk__in=get_scoped_enrollment_ids(membership),
            uuid=enrollment_uuid,
        )
    except CourseEnrollment.DoesNotExist:
        raise ValidationError(
            "Ten kurs nie należy do wybranej szkoły.", code="school_mismatch"
        ) from None


def _lock_open_enrollments(*enrollments):
    # The lock course closure takes, so an exam cannot land on a course closed in the same moment;
    # in id order, so two reassignments in opposite directions do not deadlock.
    locked = CourseEnrollment.objects.select_for_update(of=("self",)).filter(
        pk__in={enrollment.pk for enrollment in enrollments}
    )
    for enrollment in locked.order_by("pk"):
        assert_enrollment_open(enrollment)


def _validate_exam_term(scheduled_at, enrollment, *, instance):
    """`scheduledAt` sits inside the course and is unique per person.

    Without the rule an exam could land before the course began, or twice on the same minute from a duplicate submission.
    """
    if scheduled_at is None:
        return
    if timezone.localtime(scheduled_at).date() < enrollment.started_at:
        raise ValidationError(
            "Termin egzaminu nie może być wcześniejszy niż data rozpoczęcia kursu.",
            code="scheduled_before_course_start",
        )
    conflicting_exams = CourseExam.objects.filter(
        enrollment=enrollment,
        scheduled_at=scheduled_at,
    ).exclude(status=CourseExamStatus.CANCELLED)
    if instance is not None:
        conflicting_exams = conflicting_exams.exclude(pk=instance.pk)
    if conflicting_exams.exists():
        raise ValidationError(
            "Ten kursant ma już zaplanowany inny egzamin dokładnie na ten sam termin. "
            "Zmień godzinę albo odwołaj wcześniejszy wpis.",
            code="scheduled_at_conflict",
        )


def _resolve_examiner(examiner_uuid, school, *, instance):
    if examiner_uuid is None:
        return None
    # An unchanged examiner is not re-validated against today's state: the
    # form resubmits the whole exam, so treating it as newly chosen would
    # lock every later edit once that person is deactivated.
    if (
        instance is not None
        and instance.examiner_id
        and instance.examiner.user.uuid == examiner_uuid
    ):
        return instance.examiner
    examiners = get_exam_examiners(school, user_uuid=examiner_uuid)
    if not examiners:
        raise ValidationError(
            "Wybrany egzaminator nie jest aktywnym pracownikiem szkoły "
            "uprawnionym do zarządzania egzaminami.",
            code="examiner_invalid",
        )
    return examiners[0]


def save_course_exam(data, *, user, allowed_kind, membership=None, enrollment=None, instance=None):
    """Record an exam from a validated request, for staff through `membership` or for a learner on `enrollment`.

    Creates the exam or updates `instance`, keeps both enrolments' readiness in step and tells the learners what changed.
    """
    # The stored kind too: the kind sent alone let the office turn a WORD result into its own exam.
    if data["examKind"] != allowed_kind or (instance is not None and instance.kind != allowed_kind):
        message, code = KIND_REFUSALS[allowed_kind]
        raise ValidationError(message, code=code)
    # The term half of `can_record_exam_result` is the serializer's, checked against the term sent.
    if (
        membership is None
        and instance is not None
        and instance.status == CourseExamStatus.CANCELLED
    ):
        raise ValidationError(
            "Ten egzamin jest odwołany i nie przyjmuje już wyniku ani zmian. "
            "Jeśli egzamin odbył się w innym terminie, dodaj ten termin.",
            code="exam_cancelled",
        )

    enrollment = _resolve_exam_enrollment(data, membership=membership, enrollment=enrollment)
    # A result or a reassignment moves the readiness of both courses, so both must still be open.
    _lock_open_enrollments(enrollment, *([instance.enrollment] if instance is not None else []))
    _validate_exam_term(data.get("scheduledAt"), enrollment, instance=instance)

    payload = {
        "enrollment": enrollment,
        "school": enrollment.school,
        "kind": data["examKind"],
        "type": data["examType"],
        "status": data.get("status", CourseExamStatus.SCHEDULED),
        "scheduled_at": data.get("scheduledAt"),
        "theory_points": data.get("theoryPoints"),
        "practice_passed": data.get("practicePassed"),
        "result_note": data.get("resultNote", "").strip(),
        "examiner": _resolve_examiner(
            data.get("examinerUuid"), enrollment.school, instance=instance
        ),
        "course_scope": data.get("courseScope", "").strip(),
        "updated_by": user,
    }

    if instance is None:
        exam = CourseExam.objects.create(**payload, created_by=user)
        sync_readiness_from_exam(exam, updated_by=user)
        create_exam_notification(exam, created=True)
        return exam

    previous_enrollment = instance.enrollment
    previous_status, previous_scheduled_at = instance.status, instance.scheduled_at
    for field, value in payload.items():
        setattr(instance, field, value)
    instance.save()
    sync_readiness_from_exam(instance, updated_by=user)
    if instance.enrollment_id != previous_enrollment.id:
        # The exam left the old enrolment, so its readiness flags drop a
        # result that is no longer theirs; the sync above covers only the new one.
        sync_readiness_from_exams(previous_enrollment, updated_by=user)
        create_exam_reassignment_notifications(instance, previous_enrollment=previous_enrollment)
    # Not `elif`: one request can reassign and change the result, and the
    # new student deserves the result, not just the fact of an exam arriving.
    if instance.status != previous_status or instance.scheduled_at != previous_scheduled_at:
        create_exam_notification(instance, created=False)
    return instance


def _exam_reminders_enabled(user) -> bool:
    """Preferences live in their own model and may simply not exist yet.

    Absent preferences mean the defaults, and the default is to notify.
    """
    preferences = getattr(user, "notification_preferences", None)
    return preferences is None or preferences.exam_reminders


def create_exam_notification(exam, *, created):
    """Build the message that tells a student their exam changed.

    Names the date, and the points for theory, because two exams of the same kind produced two notifications nobody could tell apart.
    """
    user = exam.enrollment.user
    if not _exam_reminders_enabled(user):
        return
    label = get_exam_label_in_sentence(exam)
    scheduled_at = format_scheduled_at(exam)
    if exam.status == CourseExamStatus.SCHEDULED:
        if scheduled_at is None:
            message = f"Dodano planowany {label}."
        else:
            message = f"Twój {label} jest zaplanowany na {scheduled_at}."
        title = "Egzamin zaplanowany" if created else "Termin egzaminu zaktualizowany"
        notification_type = UserNotificationType.EXAM_SCHEDULED
        notification_status = UserNotificationStatus.INFO
        priority = UserNotificationPriority.MEDIUM
    elif exam.status in {CourseExamStatus.PASSED, CourseExamStatus.FAILED}:
        result_label = "zdany" if exam.status == CourseExamStatus.PASSED else "niezdany"
        title = "Wynik egzaminu dostępny"
        message = f"Oznaczono {label}"
        if scheduled_at is not None:
            message += f" z {scheduled_at}"
        message += f" jako {result_label}"
        if exam.type == CourseExamType.THEORY and exam.theory_points is not None:
            message += f" ({exam.theory_points} pkt)"
        message += "."
        notification_type = UserNotificationType.EXAM_RESULT
        notification_status = (
            UserNotificationStatus.SUCCESS
            if exam.status == CourseExamStatus.PASSED
            else UserNotificationStatus.WARNING
        )
        priority = (
            UserNotificationPriority.HIGH
            if exam.status == CourseExamStatus.FAILED
            else UserNotificationPriority.MEDIUM
        )
    elif exam.status == CourseExamStatus.CANCELLED:
        title = "Egzamin odwołany"
        if scheduled_at is None:
            message = f"Oznaczono {label} jako odwołany."
        else:
            message = f"Oznaczono {label} z {scheduled_at} jako odwołany."
        notification_type = UserNotificationType.EXAM_SCHEDULED
        notification_status = UserNotificationStatus.WARNING
        priority = UserNotificationPriority.MEDIUM
    else:
        return

    create_user_notification(
        user=user,
        notification_type=notification_type,
        title=title,
        message=message,
        status=notification_status,
        priority=priority,
        school_name=exam.school.name,
        action_url=student_course_exams_url(exam.enrollment),
        action_label="Zobacz egzaminy",
    )


def create_exam_reassignment_notifications(exam, *, previous_enrollment):
    """Tell both sides when an exam is corrected onto a different enrollment.

    The move used to be silent, and it is neither a schedule nor a result change, so it has its own pair of messages.
    """
    label = get_exam_label_in_sentence(exam)

    previous_user = previous_enrollment.user
    if _exam_reminders_enabled(previous_user):
        create_user_notification(
            user=previous_user,
            notification_type=UserNotificationType.EXAM_REASSIGNED,
            title="Egzamin poprawiony",
            message=f"Twój {label} został przeniesiony do innego kursanta po korekcie w panelu szkoły.",
            status=UserNotificationStatus.WARNING,
            priority=UserNotificationPriority.MEDIUM,
            # The enrolment's own school, not `exam.school`: naming where the
            # learner was enrolled stays correct if that constraint is relaxed.
            school_name=previous_enrollment.school.name,
            action_url=student_course_exams_url(previous_enrollment),
            action_label="Zobacz egzaminy",
        )

    new_user = exam.enrollment.user
    if _exam_reminders_enabled(new_user):
        create_user_notification(
            user=new_user,
            notification_type=UserNotificationType.EXAM_REASSIGNED,
            title="Egzamin przypisany do Ciebie",
            message=f"Przypisano Ci {label} po korekcie w panelu szkoły.",
            status=UserNotificationStatus.INFO,
            priority=UserNotificationPriority.MEDIUM,
            school_name=exam.school.name,
            action_url=student_course_exams_url(exam.enrollment),
            action_label="Zobacz egzaminy",
        )
