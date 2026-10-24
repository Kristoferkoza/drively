from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    Branch,
    CourseEnrollment,
    CoursePayment,
    SchoolStaffDataScope,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    OWNER_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

# One page holds two rows, so anything counted from the page cannot reach the
# numbers below. That is the whole point of the row: the tiles used to be
# counted from whatever the page happened to show.
PAGE = "?limit=2&offset=0"


def enroll(school, email, **overrides):
    student = create_user(email, first_name="Kursant", last_name=email.split("@")[0])
    defaults = {
        "user": student,
        "school": school,
        "category": "B",
        "course_label": "Standardowy",
        "status": "ACTIVE",
        "started_at": date(2026, 1, 10),
        "theory_required": 30,
        "practice_required": 30,
        "total_price": 320000,
    }
    return CourseEnrollment.objects.create(**{**defaults, **overrides})


def manager_client(school, email="counts-manager@example.com"):
    manager = create_user(email)
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    return authenticated_client(manager)


def test_roster_tiles_count_the_filtered_set_not_the_page():
    school = create_school("OSK Liczniki")
    for index in range(5):
        enrollment = enroll(school, f"counts-{index}@example.com")
        if index < 2:
            CoursePayment.objects.create(
                user=enrollment.user,
                enrollment=enrollment,
                amount=320000,
                provider_reference=f"DEMO-COUNTS-{index}",
                status="SUCCEEDED",
                paid_at=timezone.now(),
            )
    enroll(school, "counts-inactive@example.com", status="INACTIVE")

    response = manager_client(school).get(
        f"/api/v1/schools/memberships/{school.uuid}/students/{PAGE}"
    )

    assert response.status_code == 200
    assert len(response.data["items"]) == 2
    assert response.data["totalCount"] == 6
    assert response.data["activeCount"] == 5
    # Nobody has an assigned instructor, but only the five active courses wait for one.
    assert response.data["withoutInstructorCount"] == 5
    # Two paid, so four are outstanding - including the one with no payment row.
    assert response.data["unpaidCount"] == 4


def test_roster_tiles_follow_the_filter_that_built_the_list():
    school = create_school("OSK Filtr")
    for index in range(3):
        enroll(school, f"filter-active-{index}@example.com")
    enroll(school, "filter-inactive@example.com", status="INACTIVE")

    response = manager_client(school, "filter-manager@example.com").get(
        f"/api/v1/schools/memberships/{school.uuid}/students/?status=INACTIVE"
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    # The tile answers the question the filter asked, not the school-wide one.
    assert response.data["activeCount"] == 0
    # A closed course is not waiting for an instructor.
    assert response.data["withoutInstructorCount"] == 0


def test_queue_tiles_count_the_whole_queue():
    school = create_school("OSK Kolejka")
    instructor = create_user("queue-instructor@example.com", first_name="Adam")
    instructor_membership = create_membership(
        instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
    )
    for index in range(4):
        enroll(
            school,
            f"queue-preferred-{index}@example.com",
            preferred_instructor=instructor_membership,
            # Far enough back that the level is LONG on waiting days alone.
            started_at=timezone.localdate() - timedelta(days=30),
        )
    for index in range(2):
        enroll(school, f"queue-open-{index}@example.com")

    response = manager_client(school, "queue-manager@example.com").get(
        f"/api/v1/schools/memberships/{school.uuid}/students/waiting-instructor/{PAGE}"
    )

    assert response.status_code == 200
    assert len(response.data["items"]) == 2
    assert response.data["totalCount"] == 6
    assert response.data["withPreferenceCount"] == 4
    assert response.data["withActiveProposalCount"] == 0
    # All four waited thirty days, which is past the VERY_LONG threshold, and a
    # count taken from the two-row page could never reach four.
    assert response.data["longWaitCount"] == 4


def test_a_branch_reader_counts_long_waits_at_the_places_its_rows_show():
    """Four of the instructor's six waiting learners are in another branch, so the two left sit 5th and 6th."""
    school = create_school("OSK Kolejka Oddziały")
    here = Branch.objects.create(school=school, name="Kazimierz")
    elsewhere = Branch.objects.create(school=school, name="Podgórze")
    instructor = create_membership(
        create_user("branch-queue-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
    )
    for index in range(6):
        enroll(
            school,
            f"branch-queue-{index}@example.com",
            preferred_instructor=instructor,
            branch=elsewhere if index < 4 else here,
            # Started today, so only the place in the queue can make a wait long.
            started_at=timezone.localdate(),
        )
    reader = create_membership(
        create_user("branch-queue-reader@example.com"),
        school,
        OWNER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    reader.branches.set([here])

    response = authenticated_client(reader.user).get(
        f"/api/v1/schools/memberships/{school.uuid}/students/waiting-instructor/"
    )

    assert response.status_code == 200
    estimates = [row["waitEstimate"] for row in response.data["items"]]
    assert sorted(estimate["queuePosition"] for estimate in estimates) == [5, 6]
    long_rows = sum(1 for estimate in estimates if estimate["level"] in {"LONG", "VERY_LONG"})
    assert long_rows == 2
    assert response.data["longWaitCount"] == long_rows


def test_the_dashboard_and_the_roster_agree_on_who_has_no_instructor():
    """An instructor assigned by account counts as assigned even when no name was copied."""
    school = create_school("OSK Bez Instruktora")
    instructor = create_membership(
        create_user("counts-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enroll(school, "counts-assigned@example.com", assigned_instructor=instructor)
    enroll(school, "counts-unassigned@example.com")
    client = manager_client(school, "counts-agree-manager@example.com")

    dashboard = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")
    roster = client.get(f"/api/v1/schools/memberships/{school.uuid}/students/{PAGE}")

    assert dashboard.data["students"]["unassignedActiveStudents"] == 1
    assert roster.data["withoutInstructorCount"] == 1
