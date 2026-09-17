"""What a graduate is told the school also teaches, read through their own course."""

from datetime import date

import pytest
from django.utils import timezone

from apps.schools.models import CourseClosureReason, SchoolCourseOffer
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_enrollment, create_school, create_user, get_category

pytestmark = pytest.mark.django_db


def _offer(school, code, *, is_active=True):
    return SchoolCourseOffer.objects.create(
        school=school, category=get_category(code), base_price=4000, is_active=is_active
    )


def _closed_course(user, school, reason):
    return create_enrollment(
        user=user,
        school=school,
        category="B",
        status="INACTIVE",
        started_at=date(2026, 1, 10),
        closed_at=timezone.now(),
        closure_reason=reason,
    )


def _categories(user, enrollment):
    response = authenticated_client(user).get(f"/api/v1/schools/my-courses/{enrollment.uuid}/")
    assert response.status_code == 200
    return response.data["schoolOfferCategories"]


def test_a_graduate_sees_the_other_active_categories_of_their_own_school():
    school = create_school("OSK Kategorie")
    other_school = create_school("OSK Inna Szkola")
    for code in ("B", "A", "C"):
        _offer(school, code)
    _offer(school, "A1", is_active=False)
    _offer(other_school, "D")
    graduate = create_user("categories-graduate@example.com")
    enrollment = _closed_course(graduate, school, CourseClosureReason.COMPLETED)

    categories = _categories(graduate, enrollment)

    assert [category["code"] for category in categories] == ["A", "C"]
    assert all(category["name"] for category in categories)


def test_an_interrupted_course_offers_no_categories():
    school = create_school("OSK Kategorie Przerwane")
    _offer(school, "A")
    learner = create_user("categories-interrupted@example.com")
    enrollment = _closed_course(learner, school, CourseClosureReason.INTERRUPTED)

    categories = _categories(learner, enrollment)

    assert categories == []


def test_another_learner_cannot_read_the_categories_through_someone_elses_course():
    school = create_school("OSK Kategorie Obce")
    _offer(school, "A")
    graduate = create_user("categories-owner@example.com")
    stranger = create_user("categories-stranger@example.com")
    enrollment = _closed_course(graduate, school, CourseClosureReason.COMPLETED)

    response = authenticated_client(stranger).get(f"/api/v1/schools/my-courses/{enrollment.uuid}/")

    assert response.status_code == 404
    assert "schoolOfferCategories" not in str(getattr(response, "data", ""))
