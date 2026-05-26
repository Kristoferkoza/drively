from datetime import date

import pytest
from rest_framework.test import APIClient

from apps.schools.constants import MANAGER_WORK_PERMISSIONS
from apps.schools.models import SchoolReview, SchoolStaffMembership
from tests.helpers.schools import create_school, create_user, get_category

pytestmark = pytest.mark.django_db


def test_school_reviews_list_supports_filters_summary_and_pagination():
    manager = create_user("reviews-manager@example.com")
    school = create_school("OSK Opinie")
    category_b = get_category("B")
    category_a = get_category("A")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    hidden_review = SchoolReview.objects.create(
        school=school,
        author_name="Ukryty kursant",
        category=category_a,
        rating=2,
        date=date(2026, 2, 1),
        comment="Ta opinia jest ukryta.",
        is_public=False,
    )
    public_review = SchoolReview.objects.create(
        school=school,
        author_name="Anna Kursantka",
        category=category_b,
        rating=5,
        date=date(2026, 3, 1),
        comment="Bardzo dobra szkoła jazdy.",
    )
    SchoolReview.objects.create(
        school=school,
        author_name="Marek Kursant",
        category=category_b,
        rating=4,
        date=date(2026, 1, 1),
        comment="Polecam instruktora.",
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/reviews/",
        {
            "szukaj": "kursant",
            "status": "public",
            "ocena": "5",
            "kategoria": "B",
            "limit": 1,
            "offset": 0,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(public_review.uuid)
    assert response.data["items"][0]["isPublic"] is True
    assert response.data["summary"]["allCount"] == 3
    assert response.data["summary"]["publicCount"] == 2
    assert response.data["summary"]["hiddenCount"] == 1
    assert {item["rating"]: item["count"] for item in response.data["summary"]["ratingCounts"]}[5] == 1
    assert hidden_review.uuid


def test_school_reviews_list_requires_review_view_permission():
    user = create_user("reviews-no-access@example.com")
    school = create_school("OSK Bez opinii")
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions={"canViewLessons": True},
    )

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/reviews/")

    assert response.status_code == 403


def test_school_review_visibility_can_be_updated_by_review_manager():
    manager = create_user("reviews-visibility-manager@example.com")
    viewer = create_user("reviews-visibility-viewer@example.com")
    school = create_school("OSK Moderacja")
    review = SchoolReview.objects.create(
        school=school,
        author_name="Kursant",
        category=get_category("B"),
        rating=3,
        date=date(2026, 4, 1),
        comment="Opinia do moderacji.",
    )
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    SchoolStaffMembership.objects.create(
        user=viewer,
        school=school,
        permissions={"canViewReviews": True},
    )

    client = APIClient()
    client.force_authenticate(user=viewer)
    forbidden_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/reviews/{review.uuid}/",
        {"isPublic": False},
        format="json",
    )

    assert forbidden_response.status_code == 403

    client.force_authenticate(user=manager)
    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/reviews/{review.uuid}/",
        {"isPublic": False},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["isPublic"] is False
    review.refresh_from_db()
    assert review.is_public is False
