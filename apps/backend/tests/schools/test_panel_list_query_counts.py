"""L26-RUN-05 slice 1/2: the five panel lists the office lives in, guarded against N+1.

Deliberately **not** a ceiling on the number of queries. A fixed budget breaks on
every legitimate change - one more `select_related` and somebody edits the number
without reading why it moved - so it stops meaning anything within a month.

What is asserted instead is the property N+1 actually violates: **the query count
must not grow when the data does.** The same request is served twice, once over a
small dataset and once over a doubled one, and the two counts have to match. A
loop that fetches a row per result shows up immediately and cannot be silenced by
editing a constant, and a refactor that legitimately adds one join stays green.

Failures name the endpoint, because "queries went up" is not actionable and
"GET .../students/ went from 12 to 47 when the rows doubled" is.
"""

from datetime import date, timedelta

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.utils import timezone
from rest_framework.test import APIClient

from apps.payments.choices import CheckoutSessionStatus, PaymentProvider
from apps.payments.models import PaymentCheckoutSession, PaymentProduct
from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolStaffMembership,
    SchoolVehicle,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, OWNER_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user, get_category

pytestmark = pytest.mark.django_db

BASE_ROWS = 3
DOUBLED_ROWS = 6


@pytest.fixture()
def panel():
    """A school, an owner who can see everything, and a client acting as them."""
    school = create_school("OSK Zapytania")
    owner = create_user("owner-queries@example.com", first_name="Ola", last_name="Wlascicielka")
    SchoolStaffMembership.objects.create(
        user=owner,
        school=school,
        position="Właścicielka",
        # Owner set alone: dict | dict lets the right operand win, so merging the
        # instructor set on top switched the finance permissions back off.
        permissions=OWNER_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = APIClient()
    client.force_authenticate(user=owner)
    return {"school": school, "owner": owner, "client": client}


def _add_students(school, count, offset=0):
    for index in range(offset, offset + count):
        student = create_user(f"student-{index}@example.com", first_name=f"Kursant{index}")
        CourseEnrollment.objects.create(
            user=student,
            school=school,
            category="B",
            course_label="Standardowy",
            status="ACTIVE",
            started_at=date(2026, 1, 10),
            practice_done=5,
            practice_required=30,
        )


def _add_staff(school, count, offset=0):
    for index in range(offset, offset + count):
        user = create_user(f"instructor-{index}@example.com", first_name=f"Instruktor{index}")
        SchoolStaffMembership.objects.create(
            user=user,
            school=school,
            position="Instruktor",
            permissions=INSTRUCTOR_WORK_PERMISSIONS,
            categories=["B"],
        )


def _add_lessons(school, count, offset=0):
    category = get_category("B")
    instructor = SchoolStaffMembership.objects.filter(school=school).first()
    vehicle = SchoolVehicle.objects.filter(school=school).first() or SchoolVehicle.objects.create(
        school=school,
        license_category=category,
        brand="Toyota",
        model="Yaris",
        year=2025,
    )
    enrollment = CourseEnrollment.objects.filter(school=school).first()
    start = timezone.now() + timedelta(days=1)
    for index in range(offset, offset + count):
        DrivingLesson.objects.create(
            school=school,
            enrollment=enrollment,
            instructor=instructor,
            vehicle=vehicle,
            category=category,
            status=DrivingLessonStatus.SCHEDULED,
            starts_at=start + timedelta(hours=index * 2),
            ends_at=start + timedelta(hours=index * 2 + 1),
        )


def _add_checkouts(school, count, offset=0):
    product = PaymentProduct.objects.first()
    if product is None:
        return
    enrollment = CourseEnrollment.objects.filter(school=school).first()
    for index in range(offset, offset + count):
        PaymentCheckoutSession.objects.create(
            user=enrollment.user,
            product=product,
            provider=PaymentProvider.DEMO,
            provider_reference=f"QUERIES-{index}",
            status=CheckoutSessionStatus.SUCCEEDED,
            amount=10000,
            currency="PLN",
            platform_commission_rate="5.00",
            source_type="course_enrollment",
            source_id=str(enrollment.uuid),
        )


def _count_queries(client, url):
    """Serve the request once and report how many queries it took.

    `captured_queries` is a property that slices the connection log when it is
    read, so the count has to be taken before anything clears that log. Read
    after a `reset_queries()` it returns zero, and a guard that always measures
    zero is a guard that always passes.
    """

    with CaptureQueriesContext(connection) as captured:
        response = client.get(url)
    return response, len(captured.captured_queries)


def _assert_no_growth(client, url, grow, label):
    """The same request over twice the data must not cost more queries."""
    first_response, first_count = _count_queries(client, url)
    assert first_response.status_code == 200, f"{label}: {first_response.status_code}"

    grow()

    second_response, second_count = _count_queries(client, url)
    assert second_response.status_code == 200, f"{label}: {second_response.status_code}"

    assert second_count <= first_count, (
        f"{label} ({url}) took {first_count} queries over {BASE_ROWS} rows and "
        f"{second_count} over {DOUBLED_ROWS}. A count that grows with the rows is an "
        "N+1: the view is fetching something per result instead of once."
    )


def test_students_list_does_not_query_per_student(panel):
    school = panel["school"]
    _add_students(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/students/",
        lambda: _add_students(school, BASE_ROWS, offset=BASE_ROWS),
        "lista kursantów",
    )


def test_staff_list_does_not_query_per_member(panel):
    school = panel["school"]
    _add_staff(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/staff/",
        lambda: _add_staff(school, BASE_ROWS, offset=BASE_ROWS),
        "lista kadry",
    )


def test_calendar_range_does_not_query_per_lesson(panel):
    school = panel["school"]
    _add_students(school, 1)
    _add_staff(school, 1)
    _add_lessons(school, BASE_ROWS)

    start = (timezone.now() - timedelta(days=1)).date().isoformat()
    end = (timezone.now() + timedelta(days=30)).date().isoformat()

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/calendar/range/?dateFrom={start}&dateTo={end}",
        lambda: _add_lessons(school, BASE_ROWS, offset=BASE_ROWS),
        "kalendarz szkoły",
    )


def test_operations_inbox_does_not_query_per_row(panel):
    school = panel["school"]
    _add_students(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/operations/inbox/",
        lambda: _add_students(school, BASE_ROWS, offset=BASE_ROWS),
        "skrzynka operacyjna",
    )


def test_finances_overview_does_not_query_per_payment(panel):
    school = panel["school"]
    _add_students(school, 1)
    _add_checkouts(school, BASE_ROWS)

    _assert_no_growth(
        panel["client"],
        f"/api/v1/schools/memberships/{school.slug}/finances/",
        lambda: _add_checkouts(school, BASE_ROWS, offset=BASE_ROWS),
        "finanse szkoły",
    )
