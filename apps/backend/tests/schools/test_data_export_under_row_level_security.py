"""The learner's school data survives the row level security floor: the export must declare
`app.current_user`, or PostgreSQL returns empty sections while SQLite stays green.
"""

import json

import pytest

from apps.schools.models import CourseDocument
from tests.helpers.api import authenticated_client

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

    client = authenticated_client(student_user)
    response = client.get(EXPORT_URL)

    assert response.status_code == 200, response.content
    payload = json.loads(response.content)

    courses = _section(payload, "kursy")
    assert [row["uuid"] for row in courses] == [str(enrollment.uuid)]

    documents = _section(payload, "dokumenty-kursu")
    assert [row["document_number"] for row in documents] == ["PKK/2026/1"]
