"""What each data scope refuses.

Every test here reads "somebody without X does not see Y". They exist because
the reach they check used to come from a role inferred from the permission map,
which meant granting one unrelated key silently widened what a person could
read, and four call sites handed the whole school to anyone the inference failed
to describe.

PostgreSQL, not the fast SQLite lane: these paths sit on top of the tenant floor
and SQLite has no policies to enforce it.
"""

from datetime import timedelta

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
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    OWNER_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
    get_category,
)

pytestmark = pytest.mark.django_db

STAFF_URL = "/api/v1/schools/memberships/{uuid}/staff/"
STUDENTS_URL = "/api/v1/schools/memberships/{uuid}/students/"
LESSONS_URL = "/api/v1/schools/memberships/{uuid}/lessons/"
FINANCES_URL = "/api/v1/schools/memberships/{uuid}/finances/"
SETTLEMENT_URL = "/api/v1/schools/memberships/{uuid}/finances/settlement/"

_counter = {"n": 0}


def _member(school, permissions, *, scope=SchoolStaffDataScope.OWN, branches=()):
    _counter["n"] += 1
    membership = create_membership(
        create_user(f"denial-{_counter['n']}@example.com"),
        school,
        permissions,
        data_scope=scope,
        categories=["B"],
    )
    if branches:
        membership.branches.set(branches)
    return membership


def _enrollment(school, instructor=None, *, branch=None):
    _counter["n"] += 1
    return CourseEnrollment.objects.create(
        user=create_user(f"denial-student-{_counter['n']}@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=timezone.localdate(),
        assigned_instructor=instructor,
        branch=branch,
    )


def _lesson(school, instructor, enrollment, *, branch=None):
    starts_at = timezone.now() + timedelta(days=1)
    return DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        category=get_category("B"),
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(hours=2),
        branch=branch,
    )


def test_own_scope_does_not_see_a_colleagues_student():
    school = create_school("OSK Odmowy Kursanci")
    mine = _member(school, INSTRUCTOR_WORK_PERMISSIONS)
    theirs = _member(school, INSTRUCTOR_WORK_PERMISSIONS)
    _enrollment(school, mine)
    _enrollment(school, theirs)

    response = authenticated_client(mine.user).get(STUDENTS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["totalCount"] == 1


def test_branch_scope_does_not_see_another_branchs_lesson():
    school = create_school("OSK Odmowy Oddziały")
    here = Branch.objects.create(school=school, name="Mokotów")
    there = Branch.objects.create(school=school, name="Praga")
    clerk = _member(
        school,
        {**EMPTY_WORK_PERMISSIONS, "canViewLessons": True},
        scope=SchoolStaffDataScope.BRANCHES,
        branches=[here],
    )
    instructor = _member(school, INSTRUCTOR_WORK_PERMISSIONS)
    visible = _lesson(school, instructor, _enrollment(school, instructor), branch=here)
    _lesson(school, instructor, _enrollment(school, instructor), branch=there)

    response = authenticated_client(clerk.user).get(LESSONS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    uuids = [item["uuid"] for item in response.data["items"]]
    assert uuids == [str(visible.uuid)]


def test_own_scope_sees_one_row_of_the_roster_its_own():
    school = create_school("OSK Odmowy Kadra")
    viewer = _member(school, {**EMPTY_WORK_PERMISSIONS, "canViewStaff": True})
    _member(school, INSTRUCTOR_WORK_PERMISSIONS)

    response = authenticated_client(viewer.user).get(STAFF_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(viewer.user.uuid)


def test_a_finance_viewer_scoped_to_its_own_rows_reads_no_payments():
    """The permission opens the screen; the scope decides how much is on it.

    This is the case QA-DESIGN-029 worried about, answered the other way round:
    an empty finance list is honest about what this person may reach, where the
    old fallback silently showed them the whole company's payments.
    """
    school = create_school("OSK Odmowy Finanse")
    bookkeeper = _member(school, {**EMPTY_WORK_PERMISSIONS, "canViewFinances": True})
    instructor = _member(school, INSTRUCTOR_WORK_PERMISSIONS)
    _enrollment(school, instructor)

    response = authenticated_client(bookkeeper.user).get(FINANCES_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["payments"] == []

    bookkeeper.data_scope = SchoolStaffDataScope.SCHOOL
    bookkeeper.save(update_fields=["data_scope"])

    response = authenticated_client(bookkeeper.user).get(FINANCES_URL.format(uuid=school.uuid))

    assert response.data["paymentsTotalCount"] == 1


def test_a_finance_viewer_of_narrower_reach_gets_no_settlement_figures():
    """The payouts behind the settlement block belong to the seller account at
    the payment operator, which knows the school and not its branches. Beside
    rows the scope narrowed they would put one reach's revenue next to the
    whole school's payouts with nothing saying which is which, so the overview
    drops the block and the settlement detail names its reason."""
    school = create_school("OSK Odmowy Wyplaty")
    bookkeeper = _member(school, {**EMPTY_WORK_PERMISSIONS, "canViewFinances": True})
    narrow = authenticated_client(bookkeeper.user)

    overview = narrow.get(FINANCES_URL.format(uuid=school.uuid))
    detail = narrow.get(SETTLEMENT_URL.format(uuid=school.uuid))

    assert overview.status_code == 200
    assert overview.data["settlement"] is None
    assert detail.status_code == 403
    assert "zakresu danych całej szkoły" in str(detail.data["detail"])

    bookkeeper.data_scope = SchoolStaffDataScope.SCHOOL
    bookkeeper.save(update_fields=["data_scope"])
    school_wide = authenticated_client(bookkeeper.user)

    assert school_wide.get(FINANCES_URL.format(uuid=school.uuid)).data["settlement"] is not None
    assert school_wide.get(SETTLEMENT_URL.format(uuid=school.uuid)).status_code == 200


def test_nobody_grants_a_scope_wider_than_their_own():
    school = create_school("OSK Odmowy Eskalacja")
    branch = Branch.objects.create(school=school, name="Mokotów")
    admin = _member(
        school,
        {
            **EMPTY_WORK_PERMISSIONS,
            "canViewStaff": True,
            "canManageStaff": True,
            "canManageStaffPermissions": True,
        },
        scope=SchoolStaffDataScope.BRANCHES,
        branches=[branch],
    )
    # Posted to the admin's branch: the card reaches only whom the roster lists,
    # so the escalation refusal is asked about somebody the admin can see.
    target = _member(
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        scope=SchoolStaffDataScope.BRANCHES,
        branches=[branch],
    )

    response = authenticated_client(admin.user).patch(
        f"/api/v1/schools/memberships/{school.uuid}/staff/{target.user.uuid}/permissions/",
        {"dataScope": SchoolStaffDataScope.SCHOOL},
        format="json",
    )

    assert response.status_code == 403
    target.refresh_from_db()
    assert target.data_scope == SchoolStaffDataScope.BRANCHES


def test_nobody_assigns_a_branch_they_cannot_reach():
    school = create_school("OSK Odmowy Oddział Eskalacja")
    mine = Branch.objects.create(school=school, name="Mokotów")
    theirs = Branch.objects.create(school=school, name="Praga")
    admin = _member(
        school,
        {
            **EMPTY_WORK_PERMISSIONS,
            "canViewStaff": True,
            "canManageStaff": True,
            "canManageStaffPermissions": True,
        },
        scope=SchoolStaffDataScope.BRANCHES,
        branches=[mine],
    )
    target = _member(
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        scope=SchoolStaffDataScope.BRANCHES,
        branches=[mine],
    )

    response = authenticated_client(admin.user).patch(
        f"/api/v1/schools/memberships/{school.uuid}/staff/{target.user.uuid}/permissions/",
        {
            "dataScope": SchoolStaffDataScope.BRANCHES,
            "branchUuids": [str(theirs.uuid)],
        },
        format="json",
    )

    assert response.status_code == 403


def test_a_scope_change_clears_a_branch_list_that_no_longer_applies():
    school = create_school("OSK Odmowy Sprzątanie")
    branch = Branch.objects.create(school=school, name="Mokotów")
    owner = _member(school, OWNER_WORK_PERMISSIONS, scope=SchoolStaffDataScope.SCHOOL)
    target = _member(
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        scope=SchoolStaffDataScope.BRANCHES,
        branches=[branch],
    )

    response = authenticated_client(owner.user).patch(
        f"/api/v1/schools/memberships/{school.uuid}/staff/{target.user.uuid}/permissions/",
        {"dataScope": SchoolStaffDataScope.OWN},
        format="json",
    )

    assert response.status_code == 200
    target.refresh_from_db()
    assert target.data_scope == SchoolStaffDataScope.OWN
    assert list(target.branches.all()) == []


def test_managing_a_key_implies_viewing_it_however_the_request_arrives():
    """The pair invariant is closed on write, not in the form.

    A client that sends "manage without view" is not attacking anything: it is
    describing a state the system already treats as full access. Normalising it
    is honest; rejecting it would punish a script for a payload we understand.
    """
    school = create_school("OSK Odmowy Para")
    owner = _member(school, OWNER_WORK_PERMISSIONS, scope=SchoolStaffDataScope.SCHOOL)
    # Managing students reads the whole school, so the target holds the reach
    # that key needs; otherwise the card refuses the pair before normalising it.
    target = _member(school, INSTRUCTOR_WORK_PERMISSIONS, scope=SchoolStaffDataScope.SCHOOL)

    response = authenticated_client(owner.user).patch(
        f"/api/v1/schools/memberships/{school.uuid}/staff/{target.user.uuid}/permissions/",
        {
            "permissions": {
                **EMPTY_WORK_PERMISSIONS,
                "canManageStudents": True,
                "canViewStudents": False,
            }
        },
        format="json",
    )

    assert response.status_code == 200
    target.refresh_from_db()
    assert target.permissions["canViewStudents"] is True
    assert target.permissions["canManageStudents"] is True
