import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    LessonDocumentationReminder,
    SchoolStaffMembership,
)
from apps.schools.models.choices import LessonDocumentationReminderLevel
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_lesson_fixture, create_user

pytestmark = pytest.mark.django_db


def test_completion_creates_instructor_nudge():
    """Completing a lesson fires an INSTRUCTOR_NUDGE reminder for the official entry."""
    student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("nudge-completion-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/complete/",
        {"completionNote": "Jazda zakończona pomyślnie."},
        format="json",
    )

    assert response.status_code == 200, response.data

    # The official entry for this lesson must have an INSTRUCTOR_NUDGE reminder row.
    official_entry = lesson.official_entry
    assert official_entry is not None
    assert LessonDocumentationReminder.objects.filter(
        official_entry=official_entry,
        level=LessonDocumentationReminderLevel.INSTRUCTOR_NUDGE,
    ).exists()
