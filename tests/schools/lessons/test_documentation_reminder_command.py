from datetime import timedelta

import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.schools.models.choices import LessonOfficialEntryStatus
from tests.schools.lessons.factories import LessonOfficialEntryFactory


@pytest.mark.django_db
def test_command_runs_and_sends(capsys):
    LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=timezone.now() - timedelta(hours=80),
    )
    call_command("notify_lesson_documentation_reminders")
    assert "reminder" in capsys.readouterr().out.lower()
