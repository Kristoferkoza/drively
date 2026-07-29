"""AUD-03 — one branch, and the lists that can be narrowed to it.

A branch used to be readable only as a row in the full list, and no list could
be asked "what belongs to this branch". These tests pin the missing GET and the
``?branch=`` filter on staff, fleet and lessons, including the two answers that
matter more than the happy path: another school's branch is not reachable, and
a branch uuid from another school narrows a list to nothing rather than
widening it.
"""

from datetime import date, timedelta

import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    Branch,
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolStaffMembership,
    SchoolVehicle,
)
from apps.schools.permissions import EMPTY_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.services.branches import ensure_default_branch
from tests.helpers.schools import (
    create_school,
    create_user,
    get_category,
    get_next_available_lesson_start,
)

pytestmark = pytest.mark.django_db


def _setup(permissions=MANAGER_WORK_PERMISSIONS):
    school = create_school("OSK Oddziały")
    default_branch = ensure_default_branch(school)
    other_branch = Branch.objects.create(school=school, name="Praga")
    manager = create_user("branch-detail-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=permissions,
        all_branches=True,
    )
    client = APIClient()
    client.force_authenticate(user=manager)
    return client, school, default_branch, other_branch


def _branch_url(school, branch):
    return f"/api/v1/schools/memberships/{school.uuid}/branches/{branch.uuid}/"


def _vehicle(school, branch, registration):
    return SchoolVehicle.objects.create(
        school=school,
        branch=branch,
        license_category=get_category("B"),
        brand="Toyota",
        model="Yaris",
        year=2025,
        registration_number=registration,
    )


def _pinned_membership(school, branch, email):
    membership = SchoolStaffMembership.objects.create(
        user=create_user(email),
        school=school,
        position="Instruktor",
        all_branches=False,
    )
    membership.branches.set([branch])
    return membership


def _enrollment(school, email):
    return CourseEnrollment.objects.create(
        user=create_user(email),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=0,
        practice_required=30,
    )


def _lesson(school, branch, instructor, vehicle, enrollment, days_ahead):
    starts_at = get_next_available_lesson_start(days_ahead)
    return DrivingLesson.objects.create(
        school=school,
        branch=branch,
        instructor=instructor,
        vehicle=vehicle,
        enrollment=enrollment,
        category=get_category("B"),
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=90),
        status=DrivingLessonStatus.SCHEDULED,
    )


def test_a_single_branch_can_be_read_without_loading_the_whole_list():
    client, school, _, branch = _setup()

    response = client.get(_branch_url(school, branch))

    assert response.status_code == 200
    assert response.data["uuid"] == str(branch.uuid)
    assert response.data["name"] == "Praga"
    assert response.data["isDefault"] is False


def test_reading_one_branch_is_reading_settings_not_managing_them():
    viewer = {**EMPTY_WORK_PERMISSIONS, "canViewSchoolSettings": True}
    client, school, _, branch = _setup(permissions=viewer)

    assert client.get(_branch_url(school, branch)).status_code == 200
    assert (
        client.patch(
            _branch_url(school, branch),
            {"name": "Zmieniony"},
            format="json",
        ).status_code
        == 403
    )


def test_a_member_without_settings_access_cannot_read_a_branch():
    client, school, _, branch = _setup(permissions=EMPTY_WORK_PERMISSIONS)

    assert client.get(_branch_url(school, branch)).status_code == 403


def test_another_schools_branch_is_not_readable():
    client, _, _, _ = _setup()
    other = create_school("OSK Obca")
    foreign = ensure_default_branch(other)

    # Both shapes are refusals: the caller has no membership in the other
    # school, and the branch is not in their own.
    assert client.get(_branch_url(other, foreign)).status_code in (403, 404)


def test_the_fleet_list_narrows_to_one_branch():
    client, school, default_branch, branch = _setup()
    _vehicle(school, default_branch, "WA MAIN 1")
    _vehicle(school, branch, "WA PRAGA 1")

    url = f"/api/v1/schools/memberships/{school.uuid}/vehicles/"
    listed = client.get(url, {"branch": str(branch.uuid)})

    assert listed.status_code == 200
    assert [item["registrationNumber"] for item in listed.data] == ["WA PRAGA 1"]


def test_the_staff_list_narrows_to_the_people_posted_at_a_branch():
    """Assigned to it, not able to reach it.

    A school-wide membership reaches every branch; counting it here would make
    each branch look staffed by people nobody posted there, and would disagree
    with the staffCount the branch list already shows.
    """
    client, school, _, branch = _setup()
    pinned = _pinned_membership(school, branch, "branch-pinned@example.com")
    SchoolStaffMembership.objects.create(
        user=create_user("branch-wide@example.com"),
        school=school,
        all_branches=True,
    )

    url = f"/api/v1/schools/memberships/{school.uuid}/staff/"
    listed = client.get(url, {"branch": str(branch.uuid)})

    assert listed.status_code == 200
    assert [item["uuid"] for item in listed.data["items"]] == [str(pinned.user.uuid)]
    assert listed.data["totalCount"] == 1


def test_the_lesson_list_narrows_to_one_branch():
    client, school, default_branch, branch = _setup()
    instructor = _pinned_membership(school, branch, "branch-teacher@example.com")
    vehicle = _vehicle(school, branch, "WA LEK 1")
    enrollment = _enrollment(school, "branch-student@example.com")
    here = _lesson(school, branch, instructor, vehicle, enrollment, days_ahead=1)
    _lesson(school, default_branch, instructor, vehicle, enrollment, days_ahead=2)

    url = f"/api/v1/schools/memberships/{school.uuid}/lessons/"
    listed = client.get(url, {"branch": str(branch.uuid)})

    assert listed.status_code == 200
    assert [item["uuid"] for item in listed.data["items"]] == [str(here.uuid)]


def test_a_branch_from_another_school_narrows_a_list_to_nothing():
    """The filter never widens.

    The queryset is already scoped to the caller's school, so a foreign uuid
    matches nothing instead of reaching across the tenant boundary.
    """
    client, school, default_branch, _ = _setup()
    _vehicle(school, default_branch, "WA MAIN 2")
    other = create_school("OSK Obca")
    foreign = ensure_default_branch(other)
    _vehicle(other, foreign, "GD OBCA 1")

    url = f"/api/v1/schools/memberships/{school.uuid}/vehicles/"
    listed = client.get(url, {"branch": str(foreign.uuid)})

    assert listed.status_code == 200
    assert listed.data == []


def test_a_malformed_branch_filter_is_rejected_rather_than_ignored():
    """Ignoring it would hand the caller more rows than they asked for."""
    client, school, default_branch, _ = _setup()
    _vehicle(school, default_branch, "WA MAIN 3")

    url = f"/api/v1/schools/memberships/{school.uuid}/vehicles/"
    listed = client.get(url, {"branch": "nie-uuid"})

    assert listed.status_code == 400
