"""One reminder asking a learner for a review, a few days after the school closed the course.

Sent whatever the exam result or the closure reason, because asking only the satisfied would skew the reviews.
"""

from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from apps.common.db_scope import global_scope
from apps.common.panel_urls import student_course_url
from apps.schools.models import CourseEnrollment
from apps.users.models import UserNotificationDeliveryChannel
from apps.users.services.notifications import create_user_notification

REVIEW_REMINDER_DELAY = timedelta(days=3)
# A closure older than this is not a moment anybody still remembers, so it gets no late request.
REVIEW_REMINDER_WINDOW = timedelta(days=14)


def notify_course_review_reminders(*, now=None) -> int:
    now = now or timezone.now()
    sent = 0
    # A daily pass outside any request, across every school.
    with global_scope():
        due = CourseEnrollment.objects.filter(
            closed_at__lte=now - REVIEW_REMINDER_DELAY,
            closed_at__gte=now - REVIEW_REMINDER_WINDOW,
            review_reminder_sent_at__isnull=True,
            review__isnull=True,
            user__is_active=True,
        ).select_related("user", "user__notification_preferences", "school")
        for enrollment in due:
            with transaction.atomic():
                # Claimed before sending, so a second pass cannot remind twice.
                claimed = CourseEnrollment.objects.filter(
                    pk=enrollment.pk, review_reminder_sent_at__isnull=True
                ).update(review_reminder_sent_at=now)
                if not claimed:
                    continue
                preferences = getattr(enrollment.user, "notification_preferences", None)
                channels = [UserNotificationDeliveryChannel.PLATFORM]
                if preferences is None or preferences.email:
                    channels.append(UserNotificationDeliveryChannel.EMAIL)
                create_user_notification(
                    user=enrollment.user,
                    title="Jak oceniasz swój kurs?",
                    message=(
                        f"{enrollment.school.name} zakończyła Twój kurs. "
                        "Wystarczy ocena w gwiazdkach, komentarz jest opcjonalny."
                    ),
                    school_name=enrollment.school.name,
                    # The course overview carries the review form once the course is closed.
                    action_url=student_course_url(enrollment),
                    action_label="Oceń kurs",
                    delivery_channels=channels,
                )
                sent += 1
    return sent
