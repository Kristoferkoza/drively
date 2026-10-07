"""The handful of numbers a school owner asks about.

Narrowed deliberately by the owner: a few charts now. These tests pin the two
things that matter, the series are scoped to the school, and money is gated.
"""

from datetime import date, timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseInstallment,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

ANALYTICS_URL = "/api/v1/schools/memberships/{uuid}/analytics/"


def _client(school, slug, permissions):
    membership = create_membership(
        create_user(f"analytics-{slug}-{school.pk}@example.com"),
        school,
        permissions,
        categories=["B"],
    )
    return authenticated_client(membership.user)


def _enrollment(school, slug, *, practice_done="0.00"):
    return create_enrollment(
        user=create_user(f"analytics-student-{slug}-{school.pk}@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=timezone.localdate() - timedelta(days=10),
        practice_done=Decimal(practice_done),
        practice_required=Decimal("30.00"),
    )


def test_enrolments_are_counted_per_month_for_this_school_only():
    school = create_school("OSK Analityka")
    other = create_school("OSK Analityka Obca")
    client = _client(school, "manager", MANAGER_WORK_PERMISSIONS)
    _enrollment(school, "a")
    _enrollment(other, "b")

    response = client.get(ANALYTICS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert sum(point["count"] for point in response.data["enrollmentsByMonth"]) == 1
    assert response.data["activeStudentCount"] == 1


def test_the_monthly_series_spans_twelve_months_with_zeros_and_nothing_from_the_future():
    school = create_school("OSK Analityka Okno")
    client = _client(school, "window", MANAGER_WORK_PERMISSIONS)
    _enrollment(school, "recent")
    future = _enrollment(school, "future")
    future.started_at = date(9999, 12, 31)
    future.save(update_fields=["started_at"])

    response = client.get(ANALYTICS_URL.format(uuid=school.uuid))

    months = [point["month"] for point in response.data["enrollmentsByMonth"]]
    assert len(months) == 12
    assert months == sorted(months)
    assert months[-1] == timezone.localdate().strftime("%Y-%m")
    assert "9999-12" not in months
    assert sum(point["count"] for point in response.data["enrollmentsByMonth"]) == 1
    assert [point["count"] for point in response.data["lessonsByMonth"]] == [0] * 12


def test_progress_bands_place_a_student_where_they_actually_are():
    school = create_school("OSK Analityka Postep")
    client = _client(school, "manager", MANAGER_WORK_PERMISSIONS)
    _enrollment(school, "c", practice_done="20.00")  # 66% -> 51-75%

    response = client.get(ANALYTICS_URL.format(uuid=school.uuid))

    bands = {row["label"]: row["count"] for row in response.data["progressBands"]}
    assert bands["51-75%"] == 1
    assert bands["0-25%"] == 0


def test_money_is_visible_to_finance_roles():
    school = create_school("OSK Analityka Finanse")
    client = _client(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "d")
    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=1200,
        due_on=timezone.localdate(),
        paid_at=timezone.now(),
    )
    CourseInstallment.objects.create(enrollment=enrollment, amount=800, due_on=timezone.localdate())

    response = client.get(ANALYTICS_URL.format(uuid=school.uuid))

    assert response.data["showMoney"] is True
    assert response.data["money"]["paidAmount"] == 1200
    assert response.data["money"]["outstandingAmount"] == 800


def test_a_role_with_only_the_scoped_student_capability_is_denied():
    """`students:view` means "my students" for an instructor, so it cannot gate a whole-school
    report; a hand-built set, see the next test.
    """
    school = create_school("OSK Analityka Zawezenie")
    client = _client(
        school,
        "students-viewer",
        {**EMPTY_WORK_PERMISSIONS, "canViewStudents": True},
    )
    _enrollment(school, "e")

    response = client.get(ANALYTICS_URL.format(uuid=school.uuid))

    assert response.status_code == 403


def test_the_standard_instructor_preset_still_reaches_analytics_via_reviews():
    """The instructor and office presets grant `canViewReviews`, which still reaches this
    whole-school aggregate; pinned so it cannot widen further while the owner decides between
    dropping the key from the presets, a narrower gate, or accepting it.
    """
    school = create_school("OSK Analityka Instruktor Domyslny")
    client = _client(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)
    _enrollment(school, "f")

    response = client.get(ANALYTICS_URL.format(uuid=school.uuid))

    assert response.status_code == 200


def test_a_reviews_only_role_sees_the_operational_numbers_but_no_money():
    school = create_school("OSK Analityka Opinie")
    client = _client(
        school,
        "reviews-viewer",
        {**EMPTY_WORK_PERMISSIONS, "canViewReviews": True},
    )
    _enrollment(school, "e")

    response = client.get(ANALYTICS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["showMoney"] is False
    assert response.data["money"] is None
