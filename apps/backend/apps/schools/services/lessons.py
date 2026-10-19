from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.common.panel_urls import school_upcoming_lessons_url, student_course_url
from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

from ..lesson_rules import LESSON_PROPOSAL_CONFIRMATION_WINDOW, get_lesson_confirmation_deadline
from ..models import (
    DrivingLesson,
    DrivingLessonStatus,
)
from ..permissions import has_school_permission
from ..presenters.users import get_user_display_name
from .course_closure import is_enrollment_closed
from .lesson_conflicts import build_lesson_time_label
from .lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES


def get_student_response_lesson_statuses():
    return ACTIVE_LESSON_PROPOSAL_STATUSES


def validate_lesson_proposal_start(starts_at):
    if starts_at <= timezone.now() + LESSON_PROPOSAL_CONFIRMATION_WINDOW:
        raise ValidationError(
            "Propozycja jazdy musi zaczynać się później niż 24 godziny od teraz.",
            code="proposal_too_soon",
        )


def can_complete_driving_lesson(membership, lesson):
    # The register entry of a closed course is written, and an outcome recorded
    # afterwards would contradict it; the flag both clients read says the same.
    if is_enrollment_closed(lesson.enrollment):
        return False
    if has_school_permission(membership, "canManageLessons"):
        return True
    return bool(
        has_school_permission(membership, "canTeachLessons")
        and lesson.instructor_id
        and lesson.instructor_id == membership.id
    )


def can_manage_driving_lesson(membership, lesson):
    return has_school_permission(membership, "canManageLessons")


def can_mark_driving_lesson_no_show(membership, lesson):
    return can_complete_driving_lesson(membership, lesson)


def update_enrollment_next_lesson(enrollment):
    if enrollment is None:
        return
    next_lesson = (
        enrollment.driving_lessons.filter(
            status=DrivingLessonStatus.SCHEDULED,
            starts_at__gt=timezone.now(),
        )
        .order_by("starts_at", "id")
        .first()
    )
    enrollment.next_lesson_at = next_lesson.starts_at if next_lesson else None
    enrollment.save(update_fields=["next_lesson_at", "updated_at"])


@transaction.atomic
def expire_unconfirmed_lesson_proposals(*, now=None):
    now = now or timezone.now()
    cutoff = now + LESSON_PROPOSAL_CONFIRMATION_WINDOW
    lessons = list(
        DrivingLesson.objects.select_for_update(of=("self",))
        .select_related(
            "category",
            "enrollment",
            "enrollment__user",
            "driving_hour_balance",
            "driving_hour_balance__user",
            "instructor",
            "instructor__user",
            "school",
        )
        .filter(
            status=DrivingLessonStatus.PROPOSED,
            starts_at__lte=cutoff,
        )
        .order_by("starts_at", "id")
    )

    # In a request this would sweep schools the caller cannot read, and
    # expiring a proposal whose student we cannot name notifies nobody. The
    # global pass belongs to `manage.py expire_lesson_proposals`.
    lessons = [lesson for lesson in lessons if lesson.get_student() is not None]

    for lesson in lessons:
        lesson.status = DrivingLessonStatus.EXPIRED
        lesson.cancellation_reason = (
            "Propozycja wygasła, bo nie została potwierdzona przez kursanta "
            "do 24 godzin przed startem."
        )
        lesson.cancelled_at = now
        lesson.save(
            update_fields=[
                "status",
                "cancellation_reason",
                "cancelled_at",
                "updated_at",
            ]
        )
        create_lesson_notification(
            lesson,
            UserNotificationType.LESSON_PROPOSAL_EXPIRED,
            "Propozycja jazdy wygasła",
            (
                f"Propozycja jazdy w {lesson.school.name} na "
                f"{build_lesson_time_label(lesson)} wygasła, bo nie została "
                "potwierdzona na czas."
            ),
        )
        create_staff_lesson_notification(
            lesson,
            UserNotificationType.LESSON_PROPOSAL_EXPIRED,
            "Propozycja jazdy wygasła",
            (f"Kursant nie potwierdził propozycji jazdy na {build_lesson_time_label(lesson)}."),
        )

    return lessons


def create_lesson_notification(lesson, notification_type, title, message):
    student = lesson.get_student()
    if student is None:
        return

    action_url = "/profil/platnosci"
    action_label = "Zobacz usługę"
    if lesson.enrollment_id:
        action_url = student_course_url(lesson.enrollment)
        action_label = "Zobacz kurs"

    create_user_notification(
        user=student,
        notification_type=notification_type,
        title=title,
        message=message,
        status=UserNotificationStatus.INFO,
        priority=UserNotificationPriority.MEDIUM,
        school_name=lesson.school.name,
        action_url=action_url,
        action_label=action_label,
    )


def create_staff_lesson_notification(lesson, notification_type, title, message):
    if not lesson.instructor_id:
        return

    create_user_notification(
        user=lesson.instructor.user,
        notification_type=notification_type,
        title=title,
        message=message,
        status=UserNotificationStatus.INFO,
        priority=UserNotificationPriority.MEDIUM,
        school_name=lesson.school.name,
        action_url=school_upcoming_lessons_url(lesson.school),
        action_label="Zobacz plan",
    )


def respond_to_lesson_proposal(lesson, *, accepted, responded_by):
    if lesson.status != DrivingLessonStatus.PROPOSED:
        raise ValidationError(
            "Ta propozycja jazdy nie oczekuje już na decyzję.", code="proposal_not_pending"
        )

    now = timezone.now()
    if get_lesson_confirmation_deadline(lesson) <= now:
        raise ValidationError(
            "Ta propozycja jazdy wygasła, bo nie została potwierdzona na czas.",
            code="proposal_expired",
        )

    if accepted:
        lesson.status = DrivingLessonStatus.SCHEDULED
        lesson.save(update_fields=["status", "updated_at"])
        update_enrollment_next_lesson(lesson.enrollment)
        create_lesson_notification(
            lesson,
            UserNotificationType.LESSON_CONFIRMED,
            "Potwierdzono jazdę",
            (
                f"Potwierdzono Twoją jazdę w {lesson.school.name} "
                f"na {build_lesson_time_label(lesson)}."
            ),
        )
        create_staff_lesson_notification(
            lesson,
            UserNotificationType.LESSON_CONFIRMED,
            "Kursant potwierdził jazdę",
            (
                f"Potwierdzenie jazdy na {build_lesson_time_label(lesson)}: "
                f"{get_user_display_name(responded_by)}."
            ),
        )
        return lesson

    lesson.status = DrivingLessonStatus.CANCELLED
    lesson.cancellation_reason = "Kursant odrzucił zaproponowany termin."
    lesson.cancelled_by = responded_by
    lesson.cancelled_at = now
    lesson.save(
        update_fields=[
            "status",
            "cancellation_reason",
            "cancelled_by",
            "cancelled_at",
            "updated_at",
        ]
    )
    update_enrollment_next_lesson(lesson.enrollment)
    create_lesson_notification(
        lesson,
        UserNotificationType.LESSON_CANCELLED,
        "Odrzucono propozycję jazdy",
        (
            f"Odrzucono propozycję jazdy w {lesson.school.name} "
            f"na {build_lesson_time_label(lesson)}."
        ),
    )
    create_staff_lesson_notification(
        lesson,
        UserNotificationType.LESSON_CANCELLED,
        "Kursant odrzucił propozycję jazdy",
        (
            f"Odrzucenie propozycji jazdy na {build_lesson_time_label(lesson)}: "
            f"{get_user_display_name(responded_by)}."
        ),
    )
    return lesson


def build_lesson_serializer_context(membership):
    return {
        "can_complete_lesson": lambda lesson: can_complete_driving_lesson(
            membership,
            lesson,
        ),
        "can_manage_lesson": lambda lesson: can_manage_driving_lesson(
            membership,
            lesson,
        ),
        "can_mark_no_show_lesson": lambda lesson: can_mark_driving_lesson_no_show(
            membership,
            lesson,
        ),
    }
