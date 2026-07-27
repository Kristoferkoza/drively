from datetime import date

import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseEnrollment,
    SchoolReview,
    SchoolReviewStatus,
    SchoolStaffMembership,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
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
        status=SchoolReviewStatus.HIDDEN,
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
        status=SchoolReviewStatus.PENDING,
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/reviews/",
        {
            "search": "kursant",
            "status": "public",
            "rating": "5",
            "category": "B",
            "limit": 1,
            "offset": 0,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(public_review.uuid)
    assert "isPublic" not in response.data["items"][0]
    assert response.data["items"][0]["status"] == SchoolReviewStatus.PUBLIC
    assert response.data["summary"]["allCount"] == 3
    assert response.data["summary"]["publicCount"] == 1
    assert response.data["summary"]["hiddenCount"] == 1
    assert response.data["summary"]["pendingCount"] == 1
    rating_counts = {
        item["rating"]: item["count"] for item in response.data["summary"]["ratingCounts"]
    }
    assert rating_counts[5] == 1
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


def test_school_reviews_are_read_only_for_school_staff():
    manager = create_user("reviews-read-only-manager@example.com")
    school = create_school("OSK Opinie read-only")
    review = SchoolReview.objects.create(
        school=school,
        author_name="Kursant",
        category=get_category("B"),
        rating=3,
        date=date(2026, 4, 1),
        comment="Szkoła nie powinna moderować tej opinii.",
    )
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/reviews/{review.uuid}/",
        {"status": SchoolReviewStatus.HIDDEN},
        format="json",
    )

    assert response.status_code == 404
    review.refresh_from_db()
    assert review.status == SchoolReviewStatus.PUBLIC


def test_student_can_create_one_public_review_for_own_course_after_progress():
    student = create_user(
        "reviews-student@example.com",
        first_name="Anna",
        last_name="Kursantka",
        avatar_url="https://example.com/avatar.png",
    )
    school = create_school("OSK Kursant")
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        started_at=date(2026, 1, 10),
        practice_done=1,
    )

    client = APIClient()
    client.force_authenticate(user=student)
    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/review/",
        {"rating": 5, "comment": "Świetny instruktor i dobra organizacja."},
        format="json",
    )

    assert response.status_code == 201
    assert response.data["status"] == SchoolReviewStatus.PUBLIC
    assert "isPublic" not in response.data
    # First name plus the surname initial: a review is published on an
    # indexable page, so it names the author the way the seeded reviews do
    # ("Karolina W."), not with a full surname.
    assert response.data["authorName"] == "Anna K."
    assert response.data["authorAvatarUrl"] == "https://example.com/avatar.png"
    review = SchoolReview.objects.get(enrollment=enrollment)
    assert review.author == student
    assert review.school == school

    duplicate_response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/review/",
        {"rating": 4, "comment": "Druga opinia."},
        format="json",
    )

    assert duplicate_response.status_code == 400


def test_student_cannot_review_course_without_progress_or_other_user_course():
    student = create_user("reviews-too-early@example.com")
    other_student = create_user("reviews-other@example.com")
    school = create_school("OSK Za wcześnie")
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        started_at=date(2026, 1, 10),
        practice_done=0,
    )

    client = APIClient()
    client.force_authenticate(user=student)
    too_early_response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/review/",
        {"rating": 5, "comment": "Jeszcze za wcześnie."},
        format="json",
    )

    assert too_early_response.status_code == 400

    client.force_authenticate(user=other_student)
    not_found_response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/review/",
        {"rating": 5, "comment": "Nie mój kurs."},
        format="json",
    )

    assert not_found_response.status_code == 404
