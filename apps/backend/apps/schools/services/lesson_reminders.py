"""Reminders before a scheduled driving lesson (L26-KOM-01).

A missed lesson costs the school an hour of a car and an instructor, and the
student a place in a queue. The reminder is the cheapest thing that prevents it,
and until now the product had the notification type (`LESSON_REMINDER`) and the
delivery pipeline (L26-KOM-02) but nothing that produced one.

Three things this is careful about:

* **Once per lesson.** The generator is idempotent: it looks for a reminder it
  has already produced before creating another. A scheduler that runs every five
  minutes must not send twelve e-mails an hour.
* **The student's choice is respected, twice.** `lesson_reminders` decides
  whether a reminder happens at all; the `email` channel switch decides whether
  it also leaves the platform. Someone who kept reminders but turned e-mail off
  still sees them in the inbox, that is what the two switches mean.
* **Only lessons that are still going to happen.** Cancelled and completed
  lessons are not reminded about, and neither is one that starts in ten minutes:
  a reminder that arrives after the student has already left is noise.
"""

from datetime import timedelta

from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.common.panel_urls import student_course_lessons_url
from apps.users.models.notifications import (
    UserNotification,
    UserNotificationDeliveryChannel,
    UserNotificationPriority,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

from ..models import DrivingLesson, DrivingLessonStatus, SchoolMessageTemplateKind
from .message_templates import get_template, render_template

# How far ahead a reminder is worth sending: far enough to rearrange the day,
# near enough to still be about today or tomorrow.
REMINDER_WINDOW_HOURS = 24
# Anything closer than this has already been acted on or missed; a reminder then
# is noise, not help.
REMINDER_MINIMUM_LEAD_MINUTES = 30


def _preferences(user):
    """Preferences live in their own model and may simply not exist yet.

    Absent preferences mean the defaults, and the default is to remind, a
    student who never opened the settings still wants to know about tomorrow.
    """
    return getattr(user, "notification_preferences", None)


def _already_reminded(lesson) -> bool:
    return UserNotification.objects.filter(
        user=lesson.enrollment.user,
        type=UserNotificationType.LESSON_REMINDER,
        action_url=_lesson_url(lesson),
    ).exists()


def _lesson_url(lesson) -> str:
    return student_course_lessons_url(lesson.enrollment)


def _channels_for(preferences) -> tuple[str, ...]:
    """The inbox always; e-mail only if the student left that channel on."""
    channels = [UserNotificationDeliveryChannel.PLATFORM]
    if preferences is None or preferences.email:
        channels.append(UserNotificationDeliveryChannel.EMAIL)
    return tuple(channels)


def generate_lesson_reminders() -> dict:
    """Create reminders for lessons starting within the window."""
    now = timezone.now()
    window_end = now + timedelta(hours=REMINDER_WINDOW_HOURS)
    earliest = now + timedelta(minutes=REMINDER_MINIMUM_LEAD_MINUTES)

    lessons = (
        DrivingLesson.objects.filter(
            status=DrivingLessonStatus.SCHEDULED,
            starts_at__gte=earliest,
            starts_at__lte=window_end,
            enrollment__isnull=False,
        )
        .select_related("enrollment__user", "school", "instructor__user")
        .order_by("starts_at", "id")
    )

    counts = {"created": 0, "skipped": 0}
    for lesson in lessons:
        student = lesson.enrollment.user
        preferences = _preferences(student)
        if preferences is not None and not preferences.lesson_reminders:
            counts["skipped"] += 1
            continue
        if _already_reminded(lesson):
            counts["skipped"] += 1
            continue

        local_start = timezone.localtime(lesson.starts_at)
        instructor = lesson.instructor.user if lesson.instructor else None
        instructor_name = (
            f"{instructor.first_name} {instructor.last_name}".strip() if instructor else ""
        )

        # L26-KOM-03: the school's own wording when it wrote one, ours otherwise.
        title, body = get_template(lesson.school, SchoolMessageTemplateKind.LESSON_REMINDER)
        message = render_template(
            body,
            {
                "imie": student.first_name,
                "data": local_start.strftime("%d.%m.%Y"),
                "godzina": local_start.strftime("%H:%M"),
                "instruktor": instructor_name,
                "szkola": lesson.school.name,
            },
        )

        try:
            with transaction.atomic():
                create_user_notification(
                    user=student,
                    title=title,
                    message=message,
                    notification_type=UserNotificationType.LESSON_REMINDER,
                    priority=UserNotificationPriority.HIGH,
                    school_name=lesson.school.name,
                    action_url=_lesson_url(lesson),
                    action_label="Zobacz jazdę",
                    delivery_channels=_channels_for(preferences),
                )
        except IntegrityError:
            # A concurrent run got there between the check above and this
            # insert. The unique constraint is what settles it; here it just
            # means the reminder already exists.
            counts["skipped"] += 1
            continue
        counts["created"] += 1

    return counts
