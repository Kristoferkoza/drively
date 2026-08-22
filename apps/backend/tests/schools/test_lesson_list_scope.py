"""L26-SEC-03, instructor scope on the school lesson list.

A member who only teaches (canTeachLessons) must see only their own lessons and
must not be able to PII-search students of lessons they do not teach. Mirrors the
calendar's own-instructor scoping; managers/staff overseers still see everyone.
"""

from datetime import date, timedelta
from decimal import Decimal

import pytest

from apps.schools.models import (
    Branch,
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
)
from apps.schools.selectors.lessons import apply_instructor_lesson_scope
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

LESSONS_URL = "/api/v1/schools/memberships/{uuid}/lessons/"


def _instructor_with_lesson(school, slug, student_last_name):
    membership = create_membership(
        create_user(f"instructor-{slug}@example.com", first_name="Inst", last_name=slug),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        position="Instruktor",
        categories=["B"],
    )
    student = create_user(
        f"student-{slug}@example.com", first_name="Kursant", last_name=student_last_name
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=Decimal("5.00"),
        practice_required=Decimal("30.00"),
    )
    vehicle = create_vehicle(school, get_category("B"))
    starts_at = get_next_available_lesson_start()
    lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=membership,
        vehicle=vehicle,
        category=get_category("B"),
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=90),
        practice_units=2,
    )
    return membership, student, lesson


def _manager(school):
    return create_membership(
        create_user("manager@example.com"),
        school,
        MANAGER_WORK_PERMISSIONS,
        position="Manager",
    )


def test_instructor_sees_only_own_lessons():
    school = create_school("OSK Scope Lekcje")
    membership_a, _, _ = _instructor_with_lesson(school, "a", "Kowalski")
    _instructor_with_lesson(school, "b", "Nowak")

    client = authenticated_client(membership_a.user)
    response = client.get(LESSONS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["totalCount"] == 1


def test_manager_sees_every_lesson():
    school = create_school("OSK Wszystkie Lekcje")
    _instructor_with_lesson(school, "a", "Kowalski")
    _instructor_with_lesson(school, "b", "Nowak")
    manager = _manager(school)

    client = authenticated_client(manager.user)
    response = client.get(LESSONS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["totalCount"] == 2


def test_instructor_search_does_not_leak_other_students_pii():
    """The core SEC-03 criterion: instructor A cannot find instructor B's student
    by surname through the lesson-list search."""
    school = create_school("OSK PII")
    membership_a, _, _ = _instructor_with_lesson(school, "a", "Kowalski")
    _, student_b, _ = _instructor_with_lesson(school, "b", "Nowak")

    client = authenticated_client(membership_a.user)
    response = client.get(LESSONS_URL.format(uuid=school.uuid), {"search": student_b.last_name})

    assert response.status_code == 200
    assert response.data["totalCount"] == 0


def test_office_scoped_to_a_branch_does_not_see_another_branch_on_the_endpoint():
    """QA-SEC-002: the branch setting was decorative for lessons, this is the
    live-endpoint reproduction the original finding's F5 gate could not run."""
    school = create_school("OSK Oddzialy Lekcje")
    branch = Branch.objects.create(school=school, name="Mokotów")
    other_branch = Branch.objects.create(school=school, name="Praga")
    _, _, here_lesson = _instructor_with_lesson(school, "tu", "Miejscowy")
    here_lesson.branch = branch
    here_lesson.save(update_fields=["branch"])
    _, _, other_lesson = _instructor_with_lesson(school, "tam", "Obcy")
    other_lesson.branch = other_branch
    other_lesson.save(update_fields=["branch"])
    clerk = create_membership(
        create_user("clerk-branch@example.com"),
        school,
        OFFICE_WORK_PERMISSIONS,
        position="Recepcja",
        all_branches=False,
    )
    clerk.branches.set([branch])

    client = authenticated_client(clerk.user)
    response = client.get(LESSONS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    lesson_uuids = {item["uuid"] for item in response.data["items"]}
    assert lesson_uuids == {str(here_lesson.uuid)}


def test_apply_instructor_lesson_scope_limits_and_passes_through():
    school = create_school("OSK Helper")
    membership_a, _, lesson_a = _instructor_with_lesson(school, "a", "Kowalski")
    _instructor_with_lesson(school, "b", "Nowak")
    manager = _manager(school)

    base = DrivingLesson.objects.filter(school=school)
    scoped = apply_instructor_lesson_scope(base, membership_a)
    assert list(scoped) == [lesson_a]

    # A team-wide overseer is not narrowed.
    assert apply_instructor_lesson_scope(base, manager).count() == 2
