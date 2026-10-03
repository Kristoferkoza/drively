"""Reminders before a scheduled lesson: one per lesson,
and the student's own switch is respected.
"""

from datetime import timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    DrivingLessonStatus,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from apps.schools.services.lesson_reminders import generate_lesson_reminders
from apps.users.models import (
    UserNotification,
    UserNotificationDeliveryChannel,
    UserNotificationPreferences,
    UserNotificationType,
)
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    get_category,
)

pytestmark = pytest.mark.django_db


def _lesson(school, *, starts_in, status=DrivingLessonStatus.SCHEDULED, slug="a"):
    student = create_user(f"reminder-student-{slug}-{school.pk}@example.com")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=timezone.localdate(),
    )
    instructor = create_membership(
        create_user(
            f"reminder-instructor-{slug}-{school.pk}@example.com",
            first_name="Jan",
            last_name="Instruktor",
        ),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    vehicle = create_vehicle(school, get_category("B"))
    starts_at = timezone.now() + starts_in
    return create_driving_lesson(
        school=school,
        category=get_category("B"),
        enrollment=enrollment,
        instructor=instructor,
        vehicle=vehicle,
        status=status,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(hours=2),
    )


def _reminders(user):
    return UserNotification.objects.filter(user=user, type=UserNotificationType.LESSON_REMINDER)


def test_a_lesson_tomorrow_gets_a_reminder_on_both_channels():
    school = create_school("OSK Przypomnienia")
    lesson = _lesson(school, starts_in=timedelta(hours=20))

    counts = generate_lesson_reminders()

    assert counts["created"] == 1
    reminder = _reminders(lesson.enrollment.user).get()
    channels = set(reminder.deliveries.values_list("channel", flat=True))
    assert channels == {
        UserNotificationDeliveryChannel.PLATFORM,
        UserNotificationDeliveryChannel.EMAIL,
    }
    assert "Jan Instruktor" in reminder.message


def test_running_the_generator_twice_does_not_remind_twice():
    """The scheduler runs often; the student must not get twelve e-mails."""
    school = create_school("OSK Przypomnienia Idempotencja")
    lesson = _lesson(school, starts_in=timedelta(hours=10), slug="b")

    generate_lesson_reminders()
    second = generate_lesson_reminders()

    assert second["created"] == 0
    assert _reminders(lesson.enrollment.user).count() == 1


def test_a_student_who_turned_reminders_off_gets_nothing():
    school = create_school("OSK Przypomnienia Wylaczone")
    lesson = _lesson(school, starts_in=timedelta(hours=12), slug="c")
    UserNotificationPreferences.objects.create(user=lesson.enrollment.user, lesson_reminders=False)

    counts = generate_lesson_reminders()

    assert counts["created"] == 0
    assert _reminders(lesson.enrollment.user).count() == 0


def test_lessons_outside_the_window_are_left_alone():
    """Too far ahead is premature; too close has already been acted on."""
    school = create_school("OSK Przypomnienia Okno")
    far = _lesson(school, starts_in=timedelta(days=5), slug="d")
    imminent = _lesson(school, starts_in=timedelta(minutes=5), slug="e")

    counts = generate_lesson_reminders()

    assert counts["created"] == 0
    assert _reminders(far.enrollment.user).count() == 0
    assert _reminders(imminent.enrollment.user).count() == 0


def test_a_cancelled_lesson_is_not_reminded_about():
    school = create_school("OSK Przypomnienia Odwolane")
    lesson = _lesson(
        school,
        starts_in=timedelta(hours=8),
        status=DrivingLessonStatus.CANCELLED,
        slug="f",
    )

    generate_lesson_reminders()

    assert _reminders(lesson.enrollment.user).count() == 0


def test_a_lesson_of_a_closed_course_is_not_reminded_about():
    school = create_school("OSK Przypomnienia Zamkniety")
    lesson = _lesson(school, starts_in=timedelta(hours=8), slug="g")
    lesson.enrollment.closed_at = timezone.now()
    lesson.enrollment.save(update_fields=["closed_at"])

    generate_lesson_reminders()

    assert _reminders(lesson.enrollment.user).count() == 0


def test_turning_e_mail_off_keeps_the_reminder_in_the_inbox():
    """Two switches, two meanings: reminders on, e-mail off."""
    school = create_school("OSK Przypomnienia Bez Maila")
    lesson = _lesson(school, starts_in=timedelta(hours=6), slug="g")
    UserNotificationPreferences.objects.create(
        user=lesson.enrollment.user, lesson_reminders=True, email=False
    )

    generate_lesson_reminders()

    reminder = _reminders(lesson.enrollment.user).get()
    channels = set(reminder.deliveries.values_list("channel", flat=True))
    assert channels == {UserNotificationDeliveryChannel.PLATFORM}
