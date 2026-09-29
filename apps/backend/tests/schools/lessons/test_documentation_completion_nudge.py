import pytest

from apps.schools.models import (
    LessonDocumentationReminder,
)
from apps.schools.models.choices import LessonDocumentationReminderLevel
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_lesson_fixture,
    create_membership,
    create_user,
    get_past_lesson_start,
)

pytestmark = pytest.mark.django_db


def test_completion_creates_instructor_nudge():
    """Completing a lesson fires an INSTRUCTOR_NUDGE reminder for the official entry."""
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture(
        starts_at=get_past_lesson_start()
    )
    manager = create_user("nudge-completion-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)

    client = authenticated_client(manager)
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
