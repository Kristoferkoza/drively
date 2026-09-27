from datetime import timedelta

import pytest
from django.utils import timezone

from apps.schools.models import LessonDocumentationReminder
from apps.schools.models.choices import (
    LessonDocumentationReminderLevel,
    LessonOfficialEntryStatus,
)
from apps.schools.services import lesson_documentation_reminders as service
from apps.schools.services.lesson_documentation_reminders import (
    notify_lesson_documentation_reminders,
)
from apps.users.models import UserNotification
from tests.schools.lessons.factories import LessonOfficialEntryFactory


@pytest.mark.django_db
def test_overdue_entry_notifies_instructor_once():
    now = timezone.now()
    LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=now - timedelta(hours=80),
    )
    assert notify_lesson_documentation_reminders(now=now) == 1
    # Idempotent: second run sends nothing.
    assert notify_lesson_documentation_reminders(now=now) == 0
    assert LessonDocumentationReminder.objects.count() == 1


@pytest.mark.django_db
def test_one_failing_entry_does_not_stop_the_rest_of_the_pass(monkeypatch):
    """One failing entry must not stop reminders for the others (two entries, two schools), and the
    pass must still fail loudly overall, so a broken day never reads like an empty one.
    """
    now = timezone.now()
    # Processed first: `outstanding_official_entries()` orders by `ended_at`
    # ascending, and this one ended longest ago.
    failing_entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=now - timedelta(hours=200),
    )
    healthy_entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=now - timedelta(hours=80),
    )
    assert failing_entry.school_id != healthy_entry.school_id

    original_send = service.send_documentation_reminder

    def send_or_raise(*, entry, level, now):
        if entry.pk == failing_entry.pk:
            raise RuntimeError("simulated per-entry failure")
        return original_send(entry=entry, level=level, now=now)

    monkeypatch.setattr(service, "send_documentation_reminder", send_or_raise)

    with pytest.raises(service.DocumentationReminderPassIncomplete):
        service.notify_lesson_documentation_reminders(now=now)

    assert not LessonDocumentationReminder.objects.filter(official_entry=failing_entry).exists()
    assert LessonDocumentationReminder.objects.filter(official_entry=healthy_entry).exists()


@pytest.mark.django_db
def test_a_card_awaiting_the_learner_reminds_the_learner_not_the_instructor():
    now = timezone.now()
    entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=now - timedelta(hours=80),
    )
    entry.instructor_signed_at = now - timedelta(hours=79)
    entry.save(update_fields=["instructor_signed_at"])
    learner = entry.enrollment.user
    instructor = entry.lesson.instructor.user

    assert notify_lesson_documentation_reminders(now=now) == 1
    assert notify_lesson_documentation_reminders(now=now) == 0

    reminder = LessonDocumentationReminder.objects.get(official_entry=entry)
    assert reminder.recipient == learner
    assert reminder.level == LessonDocumentationReminderLevel.STUDENT_SIGNATURE
    assert reminder.notification.action_url == f"/moje-kursy/{entry.enrollment.uuid}/jazdy"
    assert reminder.notification.action_label == "Podpisz kartę"
    assert not UserNotification.objects.filter(user=instructor).exists()
