"""The documents tab counts every document once, waiting ones first-class, and filters by the state a tile names."""

from datetime import date

import pytest

from apps.schools.models import CourseDocument, CourseDocumentStatus, CourseDocumentType
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_enrollment, create_membership, create_school, create_user

pytestmark = pytest.mark.django_db

STATUSES = (
    CourseDocumentStatus.MISSING,
    CourseDocumentStatus.RECEIVED,
    CourseDocumentStatus.PENDING,
    CourseDocumentStatus.NEEDS_CORRECTION,
    CourseDocumentStatus.REJECTED,
    CourseDocumentStatus.ACCEPTED,
)


def test_the_counters_add_up_and_a_tile_state_filters_the_list():
    school = create_school("OSK Liczniki dokumentów")
    manager = create_user("doc-counts-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    types = list(CourseDocumentType.values)
    for index, status in enumerate(STATUSES):
        enrollment = create_enrollment(
            user=create_user(f"doc-counts-{index}@example.com"),
            school=school,
            category="B",
            status="ACTIVE",
            started_at=date(2026, 9, 1),
        )
        CourseDocument.objects.update_or_create(
            enrollment=enrollment, type=types[0], defaults={"status": status}
        )
    client = authenticated_client(manager)
    url = f"/api/v1/schools/memberships/{school.uuid}/documents/"

    data = client.get(url).data

    counted = (
        data["missingCount"]
        + data["toReviewCount"]
        + data["needsCorrectionCount"]
        + data["acceptedCount"]
    )
    assert counted == data["totalCount"]
    # Received and under review both wait on the school.
    assert (
        data["toReviewCount"]
        == CourseDocument.objects.filter(
            enrollment__school=school,
            status__in=(CourseDocumentStatus.RECEIVED, CourseDocumentStatus.PENDING),
        ).count()
    )
    assert data["toReviewCount"] >= 2

    waiting = client.get(url, {"state": "DELIVERED", "limit": 100}).data
    assert waiting["totalCount"] == data["toReviewCount"]
    assert {item["status"] for item in waiting["items"]} <= {"RECEIVED", "PENDING"}
