import pytest
from django.db import IntegrityError

from apps.schools.models import LessonDocumentationReminder
from apps.schools.models.choices import LessonDocumentationReminderLevel
from apps.schools.services.lesson_documentation import ensure_lesson_completion_documentation
from tests.helpers.schools import create_lesson_fixture, create_user


def _make_official_entry(lesson, user):
    """Complete a lesson and return its LessonOfficialEntry."""
    lesson.status = "COMPLETED"
    lesson.completion_note = "Test."
    lesson.completed_by = user
    lesson.completed_at = lesson.ends_at
    lesson.save(
        update_fields=["status", "completion_note", "completed_by", "completed_at", "updated_at"]
    )
    official_entry, _teaching_note = ensure_lesson_completion_documentation(
        lesson=lesson, created_by=user
    )
    return official_entry


@pytest.mark.django_db
def test_reminder_unique_per_entry_level_recipient():
    _student, instructor_user, _school, _enrollment, _instructor, lesson = create_lesson_fixture()
    entry = _make_official_entry(lesson, instructor_user)
    recipient = create_user("reminder-recipient@example.com")

    LessonDocumentationReminder.objects.create(
        official_entry=entry,
        level=LessonDocumentationReminderLevel.INSTRUCTOR_OVERDUE,
        recipient=recipient,
    )
    with pytest.raises(IntegrityError):
        LessonDocumentationReminder.objects.create(
            official_entry=entry,
            level=LessonDocumentationReminderLevel.INSTRUCTOR_OVERDUE,
            recipient=recipient,
        )
