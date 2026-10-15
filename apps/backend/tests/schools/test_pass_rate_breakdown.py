"""Pass rate split by instructor and by category (art. 43 ust. 1 pkt 6), counting the same
exams as the school-wide figure: one definition, two views.
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    SchoolStaffDataScope,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

ATTEMPTS_URL = "/api/v1/schools/memberships/{uuid}/practical-exam-attempts/"


def _instructor(school, slug):
    return create_membership(
        create_user(f"passrate-instr-{slug}@example.com", last_name=slug),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )


def _enrollment(school, slug, *, instructor=None, category="B"):
    return create_enrollment(
        user=create_user(f"passrate-student-{slug}@example.com"),
        school=school,
        category=category,
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        assigned_instructor=instructor,
    )


def _state_exam(enrollment, *, status, scheduled_at=None):
    return CourseExam.objects.create(
        enrollment=enrollment,
        school=enrollment.school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=status,
        scheduled_at=scheduled_at,
    )


def _manager_client(school):
    user = create_user(f"passrate-manager-{school.pk}@example.com")
    create_membership(user, school, MANAGER_WORK_PERMISSIONS)
    return authenticated_client(user)


def test_the_breakdown_reports_pass_rate_per_instructor():
    school = create_school("OSK Zdawalnosc Instruktorzy")
    strong = _instructor(school, "Mocny")
    weak = _instructor(school, "Slabszy")
    for index in range(5):
        _state_exam(
            _enrollment(school, f"s{index}", instructor=strong),
            status=CourseExamStatus.PASSED,
        )
    for index, status in enumerate([CourseExamStatus.PASSED] * 3 + [CourseExamStatus.FAILED] * 3):
        _state_exam(_enrollment(school, f"w{index}", instructor=weak), status=status)

    response = _manager_client(school).get(ATTEMPTS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    rows = {row["name"]: row for row in response.data["breakdown"]["instructors"]}
    by_last_name = {name.split()[-1]: row for name, row in rows.items()}
    assert by_last_name["Mocny"]["passRate"] == 100
    assert by_last_name["Mocny"]["totalCount"] == 5
    assert by_last_name["Slabszy"]["passRate"] == 50


def test_the_breakdown_reports_pass_rate_per_category():
    school = create_school("OSK Zdawalnosc Kategorie")
    for index, status in enumerate([CourseExamStatus.PASSED] * 3 + [CourseExamStatus.FAILED] * 2):
        _state_exam(_enrollment(school, f"b{index}"), status=status)
    for index in range(5):
        _state_exam(_enrollment(school, f"a{index}", category="A"), status=CourseExamStatus.PASSED)

    response = _manager_client(school).get(ATTEMPTS_URL.format(uuid=school.uuid))

    rows = {row["category"]: row for row in response.data["breakdown"]["categories"]}
    assert rows["B"]["passRate"] == 60
    assert rows["A"]["passRate"] == 100


def test_an_instructor_without_results_reports_no_attempts_not_zero_percent():
    """An instructor whose students have not sat the exam has no pass rate;
    printing 0% would be a verdict the data does not support."""
    school = create_school("OSK Zdawalnosc Bez Wynikow")
    instructor = _instructor(school, "Nowy")
    _enrollment(school, "fresh", instructor=instructor)

    response = _manager_client(school).get(ATTEMPTS_URL.format(uuid=school.uuid))

    row = next(
        entry
        for entry in response.data["breakdown"]["instructors"]
        if entry["name"].endswith("Nowy")
    )
    assert row["totalCount"] == 0
    assert row["passedCount"] == 0
    assert row["passRate"] is None


def test_under_five_attempts_the_counts_stay_and_the_percentage_does_not():
    """One attempt at 0% or 100% reads as a verdict on a person, so the rate starts at five."""
    school = create_school("OSK Zdawalnosc Mala Proba")
    single = _instructor(school, "Pojedynczy")
    _state_exam(_enrollment(school, "single", instructor=single), status=CourseExamStatus.FAILED)
    for index in range(3):
        _state_exam(_enrollment(school, f"more{index}"), status=CourseExamStatus.PASSED)
    client = _manager_client(school)

    response = client.get(ATTEMPTS_URL.format(uuid=school.uuid))

    assert response.data["summary"]["countedAttempts"] == 4
    assert response.data["summary"]["passRate"] is None
    row = next(
        entry
        for entry in response.data["breakdown"]["instructors"]
        if entry["name"].endswith("Pojedynczy")
    )
    assert (row["totalCount"], row["passedCount"], row["passRate"]) == (1, 0, None)

    _state_exam(_enrollment(school, "fifth"), status=CourseExamStatus.PASSED)
    response = client.get(ATTEMPTS_URL.format(uuid=school.uuid))

    assert response.data["summary"]["passRate"] == 80


def test_the_page_counts_the_attempts_of_the_last_year():
    """The summary, the breakdown and the list cover the window they name; an undated attempt counts from its entry."""
    school = create_school("OSK Zdawalnosc Okres")
    instructor = _instructor(school, "Roczny")
    now = timezone.now()
    _state_exam(
        _enrollment(school, "old", instructor=instructor),
        status=CourseExamStatus.FAILED,
        scheduled_at=now - timedelta(days=400),
    )
    _state_exam(
        _enrollment(school, "recent", instructor=instructor),
        status=CourseExamStatus.PASSED,
        scheduled_at=now - timedelta(days=300),
    )
    _state_exam(
        _enrollment(school, "undated", instructor=instructor), status=CourseExamStatus.PASSED
    )
    _state_exam(
        _enrollment(school, "upcoming", instructor=instructor),
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=now + timedelta(days=10),
    )

    response = _manager_client(school).get(ATTEMPTS_URL.format(uuid=school.uuid))

    assert response.data["windowDays"] == 365
    assert response.data["totalCount"] == 3
    assert response.data["summary"]["totalAttempts"] == 3
    assert response.data["summary"]["countedAttempts"] == 2
    assert response.data["summary"]["failedAttempts"] == 0
    row = response.data["breakdown"]["instructors"][0]
    assert (row["totalCount"], row["passedCount"]) == (2, 2)


def test_only_state_practical_exams_count():
    """The same population as the school-wide figure: internal exams and theory
    attempts are not a driving-test pass rate."""
    school = create_school("OSK Zdawalnosc Populacja")
    instructor = _instructor(school, "Jedyny")
    enrollment = _enrollment(school, "one", instructor=instructor)
    _state_exam(enrollment, status=CourseExamStatus.PASSED)
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.FAILED,
    )
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.FAILED,
    )

    response = _manager_client(school).get(ATTEMPTS_URL.format(uuid=school.uuid))

    row = response.data["breakdown"]["instructors"][0]
    assert row["totalCount"] == 1
    assert row["passedCount"] == 1


def test_each_figure_names_the_scope_it_was_counted_over():
    """The rate counts the whole school, the breakdown only the reader's students.

    The screen labels each figure from this field, so a scope change here reaches the label.
    """
    school = create_school("OSK Zdawalnosc Zakres")
    reader = create_membership(
        create_user("passrate-scope-reader@example.com"),
        school,
        {**INSTRUCTOR_WORK_PERMISSIONS, "canViewReviews": True},
        categories=["B"],
        data_scope=SchoolStaffDataScope.OWN,
    )
    colleague = _instructor(school, "Kolega")
    _state_exam(_enrollment(school, "reader", instructor=reader), status=CourseExamStatus.PASSED)
    _state_exam(
        _enrollment(school, "colleague", instructor=colleague), status=CourseExamStatus.FAILED
    )

    as_reader = authenticated_client(reader.user).get(ATTEMPTS_URL.format(uuid=school.uuid))
    as_manager = _manager_client(school).get(ATTEMPTS_URL.format(uuid=school.uuid))

    assert as_reader.data["summary"]["scope"] == SchoolStaffDataScope.SCHOOL
    assert as_reader.data["summary"]["countedAttempts"] == 2
    assert as_reader.data["breakdown"]["scope"] == SchoolStaffDataScope.OWN
    assert [row["uuid"] for row in as_reader.data["breakdown"]["instructors"]] == [
        str(reader.user.uuid)
    ]
    assert as_manager.data["summary"]["scope"] == SchoolStaffDataScope.SCHOOL
    assert as_manager.data["breakdown"]["scope"] == SchoolStaffDataScope.SCHOOL
    assert len(as_manager.data["breakdown"]["instructors"]) == 2
