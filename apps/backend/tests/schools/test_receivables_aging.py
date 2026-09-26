"""What the school is owed, by age (L26-AN-10 slice 3/8, AN-011).

Most of these assertions are about two things.

**Bucket edges**, because an off-by-one in an aging report is invisible: the
totals still add up and a debt simply sits in the wrong column. Every boundary
is asserted from both sides.

**The finance gate.** This payload is entirely money, and the analytics module's
usual gate is the wider student one. A test asserts that a reader who may see
the roster but not the finances is refused, because that is the failure that
would not look like a failure.
"""

from datetime import date, timedelta
from decimal import Decimal
from itertools import count

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseEnrollment,
    CourseInstallment,
)
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, OWNER_WORK_PERMISSIONS
from apps.schools.selectors.receivables_aging import (
    BUCKETS,
    apply_receivables_bucket_filter,
    bucket_date_range,
    build_receivables_aging,
    resolve_bucket_code,
)
from apps.schools.services.installments import build_installment_summary
from apps.schools.services.lesson_options import get_overdue_installment_amounts_by_enrollment
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

_reader_counter = count(1)


def _school_wide(school):
    """A reader of the whole school, which is what these numbers used to assume.

    The reports narrow to the reader's reach now, so they take a membership
    rather than a school. Every assertion below is about the numbers, not about
    who may see them, so each one reads as the widest reach; the scope cases
    live in test_analytics_data_scope.
    """
    return create_membership(
        create_user(f"report-reader-{next(_reader_counter)}@example.com"),
        school,
        OWNER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.SCHOOL,
    )


TODAY = date(2026, 8, 4)
_counter = {"n": 0}


def _enroll(school):
    _counter["n"] += 1
    return create_enrollment(
        user=create_user(f"aging-{_counter['n']}@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=Decimal("5.00"),
        practice_required=Decimal("30.00"),
    )


def _installment(enrollment, *, days_overdue, amount=100, paid=False):
    return CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=amount,
        due_on=TODAY - timedelta(days=days_overdue),
        paid_at=timezone.now() if paid else None,
    )


def _buckets(school):
    payload = build_receivables_aging(_school_wide(school), today=TODAY)
    return {item["bucket"]: item for item in payload["buckets"]}


@pytest.fixture()
def school():
    return create_school("OSK Należności")


def test_the_buckets_tile_the_whole_line_with_no_gap_and_no_overlap():
    """An aging report with a gap loses debt silently; one with an overlap doubles it."""
    edges = [(bucket.min_days_overdue, bucket.max_days_overdue) for bucket in BUCKETS]

    assert edges[0][0] is None, "the youngest bucket must be open at the bottom"
    assert edges[-1][1] is None, "the oldest bucket must be open at the top"
    for (_, previous_max), (next_min, _) in zip(edges, edges[1:], strict=False):
        assert next_min == previous_max + 1


def test_older_debt_maps_to_an_earlier_date_range():
    """The bounds swap, and getting that backwards empties every bucket."""
    bucket = next(item for item in BUCKETS if item.code == "OVERDUE_8_30")

    earliest, latest = bucket_date_range(bucket, TODAY)

    assert earliest == TODAY - timedelta(days=30)
    assert latest == TODAY - timedelta(days=8)


def test_an_instalment_not_yet_due_is_not_a_debt(school):
    _installment(_enroll(school), days_overdue=-5, amount=300)

    buckets = _buckets(school)

    assert buckets["NOT_DUE"]["amount"] == 300
    assert buckets["OVERDUE_1_7"]["amount"] == 0


def test_an_instalment_due_today_is_still_not_overdue(school):
    _installment(_enroll(school), days_overdue=0, amount=300)

    assert _buckets(school)["NOT_DUE"]["amount"] == 300


@pytest.mark.parametrize(
    ("days", "expected"),
    [
        (1, "OVERDUE_1_7"),
        (7, "OVERDUE_1_7"),
        (8, "OVERDUE_8_30"),
        (30, "OVERDUE_8_30"),
        (31, "OVERDUE_31_60"),
        (60, "OVERDUE_31_60"),
        (61, "OVERDUE_60_PLUS"),
        (400, "OVERDUE_60_PLUS"),
    ],
)
def test_each_bucket_edge_falls_on_the_side_the_spec_names(school, days, expected):
    _installment(_enroll(school), days_overdue=days, amount=100)

    buckets = _buckets(school)

    assert buckets[expected]["amount"] == 100
    assert sum(item["amount"] for item in buckets.values()) == 100


def test_a_paid_instalment_is_not_owed(school):
    _installment(_enroll(school), days_overdue=90, amount=500, paid=True)

    payload = build_receivables_aging(_school_wide(school), today=TODAY)

    assert payload["totalAmount"] == 0
    assert payload["overdueStudentCount"] == 0


def test_a_student_with_three_overdue_instalments_is_one_person_to_call(school):
    enrollment = _enroll(school)
    for _ in range(3):
        _installment(enrollment, days_overdue=10, amount=100)

    bucket = _buckets(school)["OVERDUE_8_30"]

    assert bucket["studentCount"] == 1
    assert bucket["installmentCount"] == 3
    # The amount is the opposite of the head count: it sums every instalment.
    assert bucket["amount"] == 300


def test_one_person_late_in_two_buckets_is_counted_once_overall(school):
    enrollment = _enroll(school)
    _installment(enrollment, days_overdue=5, amount=100)
    _installment(enrollment, days_overdue=90, amount=200)

    payload = build_receivables_aging(_school_wide(school), today=TODAY)

    assert payload["overdueStudentCount"] == 1
    assert payload["overdueAmount"] == 300


def test_money_not_yet_due_is_left_out_of_the_overdue_totals(school):
    enrollment = _enroll(school)
    _installment(enrollment, days_overdue=-10, amount=1000)
    _installment(enrollment, days_overdue=20, amount=250)

    payload = build_receivables_aging(_school_wide(school), today=TODAY)

    assert payload["totalAmount"] == 1250
    assert payload["overdueAmount"] == 250


def test_the_drill_down_returns_exactly_the_students_the_bucket_counted(school):
    for days in (-5, 3, 20, 45, 120):
        _installment(_enroll(school), days_overdue=days, amount=100)

    buckets = _buckets(school)
    base = CourseEnrollment.objects.filter(school=school)

    for code, item in buckets.items():
        listed = apply_receivables_bucket_filter(base, code, today=TODAY).count()
        assert listed == item["studentCount"], f"bucket {code}"


def test_the_drill_down_does_not_repeat_a_student_per_instalment(school):
    """A multi-valued join without distinct() would list this person three times."""
    enrollment = _enroll(school)
    for _ in range(3):
        _installment(enrollment, days_overdue=10, amount=100)

    listed = apply_receivables_bucket_filter(
        CourseEnrollment.objects.filter(school=school),
        "OVERDUE_8_30",
        today=TODAY,
    )

    assert listed.count() == 1


def test_an_unknown_bucket_parameter_is_ignored_rather_than_guessed():
    assert resolve_bucket_code("OVERDUE_1_7") == "OVERDUE_1_7"
    assert resolve_bucket_code("overdue_1_7") == "OVERDUE_1_7"
    assert resolve_bucket_code("NIE_MA") is None
    assert resolve_bucket_code(None) is None


def test_one_school_is_never_owed_another_school_money(school):
    other = create_school("OSK Obok")
    _installment(_enroll(other), days_overdue=30, amount=999)

    assert build_receivables_aging(_school_wide(school), today=TODAY)["totalAmount"] == 0
    assert build_receivables_aging(_school_wide(other), today=TODAY)["totalAmount"] == 999


def test_a_school_owed_nothing_still_reports_every_bucket(school):
    payload = build_receivables_aging(_school_wide(school), today=TODAY)

    assert [item["bucket"] for item in payload["buckets"]] == [bucket.code for bucket in BUCKETS]
    assert payload["totalAmount"] == 0
    assert payload["overdueStudentCount"] == 0


def test_the_endpoint_answers_for_a_finance_reader(school):
    owner = create_user("aging-owner@example.com")
    create_membership(
        owner,
        school,
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
    )
    _installment(_enroll(school), days_overdue=15, amount=400)
    client = authenticated_client(owner)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/analytics/receivables-aging/")

    assert response.status_code == 200
    assert response.json()["overdueAmount"] == 400


def test_a_reader_who_may_see_the_roster_but_not_the_money_is_refused(school):
    """The failure that would not look like a failure.

    The rest of this analytics module is gated on the student permission, which
    is deliberately wider than the finance one. Serving this payload through
    that gate would hand every outstanding balance to an instructor.
    """

    instructor = create_user("aging-instructor@example.com")
    create_membership(
        instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = authenticated_client(instructor)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/analytics/receivables-aging/")

    assert response.status_code == 403


def test_the_endpoint_is_closed_to_somebody_from_another_school(school):
    outsider = create_user("aging-outsider@example.com")
    create_membership(
        outsider,
        create_school("OSK Cudza"),
        OWNER_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = authenticated_client(outsider)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/analytics/receivables-aging/")

    assert response.status_code in (403, 404)


def test_the_schedule_the_report_and_the_booking_warning_agree_on_what_is_overdue(school):
    """Due today is not late, paid is never late, and each of the three says so."""
    today = timezone.localdate()
    enrollment = _enroll(school)
    for days_overdue, amount, paid in ((0, 100, False), (1, 200, False), (10, 400, False)):
        CourseInstallment.objects.create(
            enrollment=enrollment,
            amount=amount,
            due_on=today - timedelta(days=days_overdue),
            paid_at=timezone.now() if paid else None,
        )
    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=800,
        due_on=today - timedelta(days=5),
        paid_at=timezone.now(),
    )
    CourseInstallment.objects.create(
        enrollment=enrollment, amount=1600, due_on=today + timedelta(days=3)
    )

    schedule = build_installment_summary(enrollment)
    report = build_receivables_aging(_school_wide(school), today=today)
    warning = get_overdue_installment_amounts_by_enrollment([enrollment.id])

    assert schedule["overdueCount"] == 2
    assert schedule["overdueAmount"] == report["overdueAmount"] == warning[enrollment.id] == 600
