from datetime import timedelta

import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.schools.models import LessonDocumentationReminder
from apps.schools.models.choices import (
    LessonDocumentationReminderLevel,
    LessonOfficialEntryStatus,
)
from tests.schools.lessons.factories import LessonOfficialEntryFactory


@pytest.mark.django_db
def test_command_runs_and_sends(capsys):
    LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=timezone.now() - timedelta(hours=80),
    )
    call_command("notify_lesson_documentation_reminders")

    # `Created 0 ...` also contains "reminder" and used to pass this test
    # (QA-TESTS-001), so the count has to be exact, not just present.
    assert capsys.readouterr().out.strip() == "Created 1 lesson documentation reminder(s)."


@pytest.mark.django_db
def test_command_sends_a_manager_escalation_past_its_threshold(capsys):
    """An entry past the 168-hour manager-escalation threshold produces a
    `MANAGER_ESCALATION` reminder (QA-TESTS-001's other gap: no test ever
    exercised this level at all). The single membership this fixture builds
    is the lesson's own instructor, who also holds `canSignLessonDocumentation`
    and so qualifies through the office branch of `escalation_recipients`
    too; a second membership, an office role that is not the instructor, is
    covered by `test_tenant_scope_guard.py`, which also proves a revoked one
    does not qualify. This runs under the suite's ambient `global_scope()`
    (`conftest.py`), so it does not exercise the tenant-scope guard itself;
    that file does, the way it does for every other out-of-request command.
    """
    entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=timezone.now() - timedelta(hours=200),
    )

    call_command("notify_lesson_documentation_reminders")

    assert capsys.readouterr().out.strip() == "Created 1 lesson documentation reminder(s)."
    assert LessonDocumentationReminder.objects.filter(
        official_entry=entry,
        level=LessonDocumentationReminderLevel.MANAGER_ESCALATION,
    ).exists()
