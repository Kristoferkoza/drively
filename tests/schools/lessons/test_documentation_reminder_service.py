from datetime import timedelta

import pytest
from django.utils import timezone

from apps.schools.models import LessonDocumentationReminder
from apps.schools.models.choices import LessonOfficialEntryStatus
from apps.schools.services.lesson_documentation_reminders import (
    notify_lesson_documentation_reminders,
)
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
