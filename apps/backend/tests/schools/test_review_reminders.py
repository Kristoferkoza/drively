from datetime import date, timedelta

import pytest
from django.core import mail
from django.utils import timezone

from apps.schools.models import CourseClosureReason, CourseEnrollment, SchoolReview
from apps.schools.services.review_reminders import notify_course_review_reminders
from apps.users.models import (
    UserNotification,
    UserNotificationDelivery,
    UserNotificationDeliveryChannel,
    UserNotificationPreferences,
)
from tests.helpers.schools import create_enrollment, create_school, create_user, get_category

pytestmark = pytest.mark.django_db

NOW = timezone.now()


def _closed(slug, *, days_ago=4, reason=CourseClosureReason.COMPLETED, status="INACTIVE"):
    user = create_user(f"review-reminder-{slug}@example.com")
    return create_enrollment(
        user=user,
        school=create_school(f"OSK Opinia {slug}"),
        category="B",
        status=status,
        started_at=date(2026, 1, 10),
        closed_at=NOW - timedelta(days=days_ago) if days_ago is not None else None,
        closure_reason=reason if days_ago is not None else "",
    )


def _reminders(enrollment):
    return UserNotification.objects.filter(user=enrollment.user, action_label="Oceń kurs")


@pytest.mark.parametrize("reason", [CourseClosureReason.COMPLETED, CourseClosureReason.INTERRUPTED])
def test_a_closed_course_without_a_review_is_reminded_once_by_email(reason):
    enrollment = _closed(f"once-{reason.lower()}", reason=reason)

    first = notify_course_review_reminders(now=NOW)
    second = notify_course_review_reminders(now=NOW + timedelta(days=1))

    assert (first, second) == (1, 0)
    reminder = _reminders(enrollment).get()
    # The overview carries the review form; the exams tab no longer does.
    assert reminder.action_url == f"/moje-kursy/{enrollment.uuid}"
    assert UserNotificationDelivery.objects.filter(
        notification=reminder, channel=UserNotificationDeliveryChannel.EMAIL
    ).exists()
    enrollment.refresh_from_db()
    assert enrollment.review_reminder_sent_at is not None


def test_nothing_is_sent_before_the_delay_after_the_window_or_for_a_running_course():
    fresh = _closed("fresh", days_ago=1)
    stale = _closed("stale", days_ago=30)
    running = _closed("running", days_ago=None, status="ACTIVE")

    assert notify_course_review_reminders(now=NOW) == 0
    for enrollment in (fresh, stale, running):
        assert not _reminders(enrollment).exists()


def test_a_course_already_reviewed_gets_no_reminder():
    enrollment = _closed("reviewed")
    SchoolReview.objects.create(
        school=enrollment.school,
        enrollment=enrollment,
        author=enrollment.user,
        author_name="Jan K.",
        category=get_category("B"),
        rating=5,
    )

    assert notify_course_review_reminders(now=NOW) == 0
    assert not _reminders(enrollment).exists()


def test_the_email_channel_follows_the_learner_preference():
    enrollment = _closed("no-email")
    UserNotificationPreferences.objects.create(user=enrollment.user, email=False)

    assert notify_course_review_reminders(now=NOW) == 1
    reminder = _reminders(enrollment).get()
    assert not UserNotificationDelivery.objects.filter(
        notification=reminder, channel=UserNotificationDeliveryChannel.EMAIL
    ).exists()
    assert CourseEnrollment.objects.get(pk=enrollment.pk).review_reminder_sent_at is not None
    assert mail.outbox == []
