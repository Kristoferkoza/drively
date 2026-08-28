"""L26-KUR-01, instructor scope on the school student roster.

A member who only teaches sees the courses assigned to them, not the whole
school's roster with its contact data. Managers and the office keep the school
they already had; an office member scoped to branches keeps their branches.
"""

from datetime import date, timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.schools.models import (
    Branch,
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
)
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    get_category,
    get_next_available_lesson_start,
)

pytestmark = pytest.mark.django_db

STUDENTS_URL = "/api/v1/schools/memberships/{uuid}/students/"
STUDENT_DETAIL_URL = "/api/v1/schools/memberships/{uuid}/students/{enrollment}/"
WAITING_URL = "/api/v1/schools/memberships/{uuid}/students/waiting-instructor/"


def _instructor(school, slug, *, branch=None):
    return create_membership(
        create_user(f"instructor-{slug}@example.com", first_name="Inst", last_name=slug),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        data_scope=(SchoolStaffDataScope.OWN if branch is None else SchoolStaffDataScope.BRANCHES),
    )


def _enrollment(school, slug, last_name, *, instructor=None, branch=None):
    return CourseEnrollment.objects.create(
        user=create_user(f"student-{slug}@example.com", first_name="Kursant", last_name=last_name),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=Decimal("5.00"),
        practice_required=Decimal("30.00"),
        assigned_instructor=instructor,
        branch=branch,
    )


def _staff(school, slug, permissions, *, branches=()):
    # Without branches the helper derives the scope from the permission map,
    # the same way the migration did; with them the answer is not derivable.
    scoped = {"data_scope": SchoolStaffDataScope.BRANCHES} if branches else {}
    membership = create_membership(
        create_user(f"{slug}@example.com"),
        school,
        permissions,
        **scoped,
    )
    if branches:
        membership.branches.set(branches)
    return membership


def _list_students(user, school):
    client = authenticated_client(user)
    return client.get(STUDENTS_URL.format(uuid=school.uuid))


def test_instructor_sees_only_assigned_students():
    school = create_school("OSK Scope Kursanci")
    instructor_a = _instructor(school, "a")
    instructor_b = _instructor(school, "b")
    _enrollment(school, "a", "Kowalski", instructor=instructor_a)
    _enrollment(school, "b", "Nowak", instructor=instructor_b)
    _enrollment(school, "waiting", "Czekajaca")

    response = _list_students(instructor_a.user, school)

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["fullName"] == "Kursant Kowalski"


def test_instructor_search_does_not_leak_other_students_pii():
    school = create_school("OSK PII Kursanci")
    instructor_a = _instructor(school, "a")
    instructor_b = _instructor(school, "b")
    _enrollment(school, "a", "Kowalski", instructor=instructor_a)
    _enrollment(school, "b", "Nowak", instructor=instructor_b)

    client = authenticated_client(instructor_a.user)
    response = client.get(STUDENTS_URL.format(uuid=school.uuid), {"search": "Nowak"})

    assert response.status_code == 200
    assert response.data["totalCount"] == 0


def test_instructor_cannot_open_other_students_card():
    school = create_school("OSK Karta Kursanta")
    instructor_a = _instructor(school, "a")
    instructor_b = _instructor(school, "b")
    other = _enrollment(school, "b", "Nowak", instructor=instructor_b)

    client = authenticated_client(instructor_a.user)
    response = client.get(
        STUDENT_DETAIL_URL.format(uuid=school.uuid, enrollment=other.uuid),
    )

    assert response.status_code == 404


def test_manager_and_office_see_the_whole_roster():
    school = create_school("OSK Biuro Kursanci")
    instructor_a = _instructor(school, "a")
    _enrollment(school, "a", "Kowalski", instructor=instructor_a)
    _enrollment(school, "waiting", "Czekajaca")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    office = _staff(school, "office", OFFICE_WORK_PERMISSIONS)

    for membership in (manager, office):
        response = _list_students(membership.user, school)
        assert response.status_code == 200
        assert response.data["totalCount"] == 2


def test_office_scoped_to_a_branch_sees_only_that_branch():
    school = create_school("OSK Oddzialy Kursanci")
    home = Branch.objects.create(school=school, name="Centrum")
    other = Branch.objects.create(school=school, name="Poludnie")
    _enrollment(school, "home", "Kowalski", branch=home)
    _enrollment(school, "other", "Nowak", branch=other)
    office = _staff(school, "office-branch", OFFICE_WORK_PERMISSIONS, branches=[home])

    response = _list_students(office.user, school)

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["fullName"] == "Kursant Kowalski"


def test_instructor_standing_in_for_a_colleague_sees_that_student():
    """Standing in: I drive their lesson, so I reach their card, otherwise the
    "Karta" link in the documentation queue (DOC-05) would lead to a 404."""
    school = create_school("OSK Zastepstwo")
    instructor_a = _instructor(school, "a")
    instructor_b = _instructor(school, "b")
    enrollment = _enrollment(school, "b", "Nowak", instructor=instructor_b)
    vehicle = create_vehicle(school, get_category("B"))
    starts_at = get_next_available_lesson_start()
    DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor_a,
        vehicle=vehicle,
        category=get_category("B"),
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=90),
        practice_units=2,
    )

    response = _list_students(instructor_a.user, school)

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["fullName"] == "Kursant Nowak"


def test_a_view_only_membership_sees_the_roster_its_scope_allows():
    """The permission opens the screen; the scope decides how much of it.

    "Kursanci: podgląd" used to mean the whole roster for anyone the role
    vocabulary did not classify, which after the roles are gone would be
    everyone. The key still works; what it shows is now a separate, stored
    decision, so the same person reaches nothing until somebody widens them.
    """
    school = create_school("OSK Podglad Kursanci")
    instructor_a = _instructor(school, "a")
    _enrollment(school, "a", "Kowalski", instructor=instructor_a)
    _enrollment(school, "waiting", "Czekajaca")
    viewer = _staff(school, "viewer", {"canViewStudents": True})

    response = _list_students(viewer.user, school)

    assert response.status_code == 200
    assert response.data["totalCount"] == 0

    viewer.data_scope = SchoolStaffDataScope.SCHOOL
    viewer.save(update_fields=["data_scope"])

    response = _list_students(viewer.user, school)

    assert response.status_code == 200
    assert response.data["totalCount"] == 2


def test_instructor_does_not_see_the_unassigned_queue():
    """A course waiting for an instructor belongs to nobody yet, so it stays
    with the office that assigns it, the instructor queue is not a roster
    back door."""
    school = create_school("OSK Kolejka Kursanci")
    instructor_a = _instructor(school, "a")
    _enrollment(school, "a", "Kowalski", instructor=instructor_a)
    _enrollment(school, "waiting", "Czekajaca")

    client = authenticated_client(instructor_a.user)
    response = client.get(WAITING_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["totalCount"] == 0


def test_a_lesson_nobody_settled_stops_being_the_next_one():
    """The column is fed by a snapshot that keeps pointing at a past lesson.

    `next_lesson_at` is written when a lesson is closed, so a lesson nobody
    settled leaves it behind: the roster read "najbliższa lekcja 13.08" on
    16 August, which is the one thing that column must never say. An unsettled
    lesson belongs to the "do uzupełnienia" queue, not to the future.
    """
    school = create_school("OSK Przeterminowana")
    manager = _staff(school, "manager-stale", MANAGER_WORK_PERMISSIONS)
    past = _enrollment(school, "stale", "Zalegly")
    past.next_lesson_at = timezone.now() - timedelta(days=3)
    past.save(update_fields=["next_lesson_at"])
    upcoming = _enrollment(school, "fresh", "Nadchodzacy")
    upcoming.next_lesson_at = timezone.now() + timedelta(days=2)
    upcoming.save(update_fields=["next_lesson_at"])

    response = _list_students(manager.user, school)

    by_name = {row["lastName"]: row["nextLessonAt"] for row in response.data["items"]}
    assert by_name["Zalegly"] is None
    assert by_name["Nadchodzacy"] is not None
