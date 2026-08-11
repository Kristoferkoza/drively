"""The learner's school data has to survive the row level security floor.

Documents and course chat are the three tables with policies on them, and a
learner passes those policies on `app.current_user` alone. If the export forgets
to declare that, PostgreSQL answers with empty sections while SQLite answers
with full ones, so the fast lane would stay green while the file handed to the
person is missing exactly the part a school keeps about them.
"""

import json

import pytest
from rest_framework.test import APIClient

from apps.schools.models import CourseDocument

pytestmark = pytest.mark.django_db

EXPORT_URL = "/api/v1/auth/account/export/"


def _section(payload: dict, name: str) -> list[dict]:
    return next(section for section in payload["sekcje"] if section["nazwa"] == name)["dane"]


def test_export_carries_school_data_that_sits_behind_policies(enrollment, student_user):
    CourseDocument.objects.create(
        enrollment=enrollment,
        type="PKK",
        status="VERIFIED",
        document_number="PKK/2026/1",
    )

    client = APIClient()
    client.force_authenticate(user=student_user)
    response = client.get(EXPORT_URL)

    assert response.status_code == 200, response.content
    payload = json.loads(response.content)

    courses = _section(payload, "kursy")
    assert [row["uuid"] for row in courses] == [str(enrollment.uuid)]

    documents = _section(payload, "dokumenty-kursu")
    assert [row["document_number"] for row in documents] == ["PKK/2026/1"]
