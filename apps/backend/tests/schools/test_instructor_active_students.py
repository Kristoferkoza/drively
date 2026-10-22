"""The instructor workload number counts real assignments, the number the office
uses to decide who gets the next student.
"""

import ast
from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path

import pytest
from django.utils import timezone

from apps.schools.models import SchoolStaffMembership
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, OWNER_WORK_PERMISSIONS
from apps.schools.selectors.analytics_scope import enrollment_reach
from apps.schools.selectors.course_chat import get_staff_chat_enrollments
from apps.schools.selectors.staff_counts import with_active_students_count
from apps.schools.selectors.student_wait_estimates import (
    build_school_student_wait_estimate,
    build_school_student_wait_estimates,
)
from apps.schools.selectors.students import get_scoped_enrollment_ids
from apps.schools.services.lesson_documentation.access import can_view_enrollment_documentation
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    get_category,
)

pytestmark = pytest.mark.django_db

SCHOOLS_ROOT = Path(__file__).resolve().parents[2] / "apps" / "schools"


def _instructor(school):
    return create_membership(
        create_user("counted-instructor@example.com", first_name="Adam", last_name="I"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )


def _enrollment(school, slug, *, instructor, status="ACTIVE", closed_at=None):
    return create_enrollment(
        user=create_user(f"{slug}@example.com", first_name="Kursant", last_name=slug),
        school=school,
        category="B",
        course_label="Standardowy",
        status=status,
        started_at=date(2026, 1, 10),
        practice_done=Decimal("1.00"),
        practice_required=Decimal("30.00"),
        assigned_instructor=instructor,
        closed_at=closed_at,
    )


def _count(instructor):
    membership = with_active_students_count(
        SchoolStaffMembership.objects.filter(pk=instructor.pk)
    ).get()
    return membership.active_students_count


def test_the_count_follows_the_assignments():
    school = create_school("OSK Licznik")
    instructor = _instructor(school)
    assert _count(instructor) == 0

    _enrollment(school, "pierwszy", instructor=instructor)
    _enrollment(school, "drugi", instructor=instructor)

    assert _count(instructor) == 2


def test_inactive_and_closed_courses_do_not_count():
    school = create_school("OSK Licznik Zamkniete")
    instructor = _instructor(school)
    _enrollment(school, "aktywny", instructor=instructor)
    _enrollment(school, "nieaktywny", instructor=instructor, status="INACTIVE")

    _enrollment(school, "zamkniety", instructor=instructor, closed_at=timezone.now())

    assert _count(instructor) == 1


def test_another_instructors_students_do_not_count():
    school = create_school("OSK Licznik Cudzy")
    instructor = _instructor(school)
    other = create_membership(
        create_user("other-instructor@example.com", first_name="Ewa", last_name="I"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    _enrollment(school, "moj", instructor=instructor)
    _enrollment(school, "cudzy", instructor=other)

    assert _count(instructor) == 1


def _lesson_with(instructor, enrollment, days=2):
    return create_driving_lesson(
        enrollment=enrollment,
        school=enrollment.school,
        instructor=instructor,
        category=get_category("B"),
        starts_at=timezone.now() + timedelta(days=days),
    )


def _staff_card(school, instructor):
    owner = create_membership(
        create_user("card-owner@example.com", first_name="Olga", last_name="W"),
        school,
        OWNER_WORK_PERMISSIONS,
    )
    client = authenticated_client(owner.user)
    return client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/{instructor.user.uuid}/"
    ).data


def test_a_student_taught_as_a_stand_in_counts_once():
    school = create_school("OSK Licznik Zastepstwo")
    instructor = _instructor(school)
    other = create_membership(
        create_user("stand-in-other@example.com", first_name="Ewa", last_name="I"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    mine = _enrollment(school, "moj-z-jazda", instructor=instructor)
    covered = _enrollment(school, "w-zastepstwie", instructor=other)
    _lesson_with(instructor, mine)
    _lesson_with(instructor, covered)

    assert _count(instructor) == 2
    assert _count(other) == 1


@pytest.mark.parametrize(
    ("status", "reaches"),
    [
        ("PROPOSED", True),
        ("SCHEDULED", True),
        ("COMPLETED", True),
        ("NO_SHOW", True),
        ("CANCELLED", False),
        ("EXPIRED", False),
    ],
)
def test_only_a_lesson_that_takes_place_lets_a_stand_in_reach_the_student(status, reaches):
    school = create_school("OSK Licznik Statusy")
    instructor = _instructor(school)
    other = create_membership(
        create_user("status-other@example.com", first_name="Ewa", last_name="I"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    covered = _enrollment(school, "status-zastepstwo", instructor=other)
    lesson = _lesson_with(instructor, covered)
    lesson.status = status
    lesson.save(update_fields=["status"])

    assert _count(instructor) == (1 if reaches else 0)
    scoped = {row["pk"] for row in get_scoped_enrollment_ids(instructor)}
    assert (covered.pk in scoped) is reaches
    assert get_staff_chat_enrollments(instructor).filter(pk=covered.pk).exists() is reaches
    assert (covered.pk in {row["id"] for row in enrollment_reach(instructor)}) is reaches
    assert can_view_enrollment_documentation(instructor, covered) is reaches


TEACHER_LOOKUPS = ("instructor", "instructor_id", "instructor__in")


def _chain(node):
    """The keywords of every ``filter`` in a queryset chain, and the expression it starts from."""
    keywords = set()
    while isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute):
        if node.func.attr == "filter":
            keywords |= {keyword.arg or "" for keyword in node.keywords}
        node = node.func.value
    return keywords, node


def _teaches_with_no_status(keywords, prefix=""):
    lookups = {f"{prefix}{lookup}" for lookup in TEACHER_LOOKUPS}
    return bool(keywords & lookups) and f"{prefix}status__in" not in keywords


def _stand_in_reads_without_status(path):
    """Enrolments reached through an instructor's lessons with no status filter.

    Three spellings: lessons narrowed to ``values("enrollment[_id]")``, an enrolment's
    ``driving_lessons`` relation, and a ``driving_lessons__instructor`` lookup.
    """
    found = set()
    for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
        if not (isinstance(node, ast.Call) and isinstance(node.func, ast.Attribute)):
            continue
        method = node.func.attr
        keywords, start = _chain(node.func.value if method != "filter" else node)
        to_enrollments = method in {"values", "values_list"} and any(
            isinstance(arg, ast.Constant) and arg.value in {"enrollment", "enrollment_id"}
            for arg in node.args
        )
        through_relation = method == "filter" and ast.unparse(start).endswith("driving_lessons")
        if ((to_enrollments or through_relation) and _teaches_with_no_status(keywords)) or (
            method == "filter" and _teaches_with_no_status(keywords, "driving_lessons__")
        ):
            found.add(f"{path.relative_to(SCHOOLS_ROOT).as_posix()}:{node.lineno}")
    return sorted(found)


def test_no_scope_reads_a_stand_in_from_lessons_of_every_status():
    found = [
        line
        for path in sorted(SCHOOLS_ROOT.rglob("*.py"))
        if "migrations" not in path.parts
        for line in _stand_in_reads_without_status(path)
    ]

    assert found == []


def test_home_connections_and_student_list_agree_for_a_stand_in():
    school = create_school("OSK Licznik Wszedzie")
    instructor = _instructor(school)
    other = create_membership(
        create_user("everywhere-other@example.com", first_name="Ewa", last_name="I"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    _enrollment(school, "przypisany", instructor=instructor)
    _lesson_with(instructor, _enrollment(school, "zastepstwo", instructor=other))
    _enrollment(school, "cudzy-bez-jazdy", instructor=other)
    _enrollment(school, "nieaktywny", instructor=instructor, status="INACTIVE")
    client = authenticated_client(instructor.user)

    [home] = client.get("/api/v1/dashboard/praca/").data
    [card] = client.get("/api/v1/schools/connections/").data["instructorAffiliations"]
    roster = client.get(f"/api/v1/schools/memberships/{school.uuid}/students/?limit=10&offset=0")

    assert home["activeStudents"] == 2
    assert card["activeStudents"] == 2
    assert roster.data["activeCount"] == 2
    assert _staff_card(school, instructor)["activeStudentsCount"] == 2


def test_the_staff_card_counts_past_its_preview_of_eight():
    school = create_school("OSK Licznik Karta")
    instructor = _instructor(school)
    for number in range(9):
        enrollment = _enrollment(school, f"kursant-{number}", instructor=instructor)
        _lesson_with(instructor, enrollment, days=2 + number)
    # Assigned but not driven with yet, which the card used to leave out.
    _enrollment(school, "bez-jazdy", instructor=instructor)

    card = _staff_card(school, instructor)

    assert card["activeStudentsCount"] == 10
    assert len(card["activeStudents"]) == 8
    assert card["upcomingLessonsCount"] == 9
    assert len(card["upcomingLessons"]) == 8


def test_the_wait_estimate_weighs_the_preferred_instructor_by_the_same_count():
    school = create_school("OSK Licznik Kolejka")
    preferred = _instructor(school)
    other = create_membership(
        create_user("queue-other@example.com", first_name="Ewa", last_name="I"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    _enrollment(school, "przypisany", instructor=preferred)
    _enrollment(school, "przypisany-drugi", instructor=preferred)
    # Wanted the preferred instructor but was given another one, so it loads the other.
    create_enrollment(
        user=create_user("wolal-innego@example.com", first_name="Kursant", last_name="Inny"),
        school=school,
        category="B",
        started_at=date(2026, 1, 10),
        preferred_instructor=preferred,
        assigned_instructor=other,
    )
    waiting = create_enrollment(
        user=create_user("czeka@example.com", first_name="Kursant", last_name="Czeka"),
        school=school,
        category="B",
        started_at=date(2026, 1, 10),
        preferred_instructor=preferred,
    )

    single = build_school_student_wait_estimate(waiting)
    [batched] = build_school_student_wait_estimates([waiting]).values()

    assert single.instructorActiveStudentsCount == 2
    assert batched.instructorActiveStudentsCount == 2
    assert _count(preferred) == 2
