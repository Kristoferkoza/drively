"""QA-28: records without a branch column were visible to the whole school.

Office tasks, learner inquiries and service orders had no branch, so a member
scoped to branches read every one of them, and the theory instructor picker
offered the whole staff. The owner's ruling of 2026-09-05: a branch column on
the three models, filed at creation where the creator works, and an empty
branch means "visible to the whole school" rather than a guessed default. The
picker is a query fix, not a migration: staff already sit in branches.
"""

import pytest
from rest_framework.test import APIClient

from apps.common.db_scope import global_scope
from apps.schools.models import Branch, OfficeTask, SchoolServiceOrder, StudentLead
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.services.branches import ensure_default_branch
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_selling_school, create_user
from tests.schools.test_service_orders import create_paid_service_order

pytestmark = pytest.mark.django_db

TASKS_URL = "/api/v1/schools/memberships/{uuid}/office-tasks/"
TASK_URL = "/api/v1/schools/memberships/{uuid}/office-tasks/{task}/"
PUBLIC_LEADS_URL = "/api/v1/schools/public/{uuid}/leads/"
LEADS_URL = "/api/v1/schools/memberships/{uuid}/student-leads/"
LEAD_URL = "/api/v1/schools/memberships/{uuid}/student-leads/{lead}/"
ORDERS_URL = "/api/v1/schools/memberships/{uuid}/service-orders/"
ORDER_URL = "/api/v1/schools/memberships/{uuid}/service-orders/{order}/"
SESSIONS_URL = "/api/v1/schools/memberships/{uuid}/theory-sessions/"
INSTRUCTOR_OPTIONS_URL = "/api/v1/schools/memberships/{uuid}/theory-sessions/instructors/"


def _school():
    school = create_selling_school("OSK Dwa Oddzialy")
    return (
        school,
        ensure_default_branch(school),
        Branch.objects.create(school=school, name="Podgórze"),
    )


def _member(
    school,
    slug,
    branches,
    permissions=MANAGER_WORK_PERMISSIONS,
    *,
    scope=SchoolStaffDataScope.BRANCHES,
):
    membership = create_membership(
        create_user(f"unfiled-{slug}-{school.pk}@example.com"),
        school,
        permissions,
        data_scope=scope,
    )
    membership.branches.set(branches)
    return membership


def test_office_tasks_are_filed_where_the_creator_works_and_read_by_branch():
    school, default_branch, other_branch = _school()
    creator = _member(school, "creator", [other_branch])
    reader = _member(school, "reader", [default_branch])
    everyone = _member(school, "everyone", [], scope=SchoolStaffDataScope.SCHOOL)

    created = authenticated_client(creator.user).post(
        TASKS_URL.format(uuid=school.uuid), {"title": "Zadzwonić do drukarni"}, format="json"
    )
    assert created.status_code == 201
    filed = OfficeTask.objects.get(title="Zadzwonić do drukarni")
    assert filed.branch == other_branch
    unfiled = OfficeTask.objects.create(
        school=school, title="Bez oddziału", created_by=everyone.user
    )

    listed = authenticated_client(reader.user).get(TASKS_URL.format(uuid=school.uuid))
    assert listed.status_code == 200
    assert {row["uuid"] for row in listed.data["tasks"]} == {str(unfiled.uuid)}

    closed = authenticated_client(reader.user).patch(
        TASK_URL.format(uuid=school.uuid, task=filed.uuid), {"done": True}, format="json"
    )
    assert closed.status_code == 404

    school_wide = authenticated_client(everyone.user).get(TASKS_URL.format(uuid=school.uuid))
    assert {row["uuid"] for row in school_wide.data["tasks"]} == {
        str(filed.uuid),
        str(unfiled.uuid),
    }


def test_an_inquiry_from_the_public_form_reaches_every_branch_and_a_filed_one_its_own():
    school, default_branch, other_branch = _school()
    reader = _member(school, "reader", [default_branch])
    inquiry = {"name": "Ola", "category": "B", "phone": "+48 601 202 303"}
    assert (
        APIClient()
        .post(PUBLIC_LEADS_URL.format(uuid=school.uuid), inquiry, format="json")
        .status_code
        == 201
    )
    assert (
        APIClient()
        .post(PUBLIC_LEADS_URL.format(uuid=school.uuid), {**inquiry, "name": "Ewa"}, format="json")
        .status_code
        == 201
    )
    with global_scope():
        public = StudentLead.objects.get(name="Ola")
        filed = StudentLead.objects.get(name="Ewa")
        assert public.branch is None
        StudentLead.objects.filter(pk=filed.pk).update(branch=other_branch)

    listed = authenticated_client(reader.user).get(LEADS_URL.format(uuid=school.uuid))
    assert listed.status_code == 200
    assert [row["name"] for row in listed.data["leads"]] == ["Ola"]

    touched = authenticated_client(reader.user).patch(
        LEAD_URL.format(uuid=school.uuid, lead=filed.uuid), {"status": "CONTACTED"}, format="json"
    )
    assert touched.status_code == 404


def test_a_learner_s_order_has_no_branch_and_a_filed_order_is_read_by_its_branch():
    school, default_branch, other_branch = _school()
    reader = _member(school, "reader", [default_branch])
    _service, unfiled = create_paid_service_order(create_user("kupujacy@example.com"), school)
    _other_service, filed = create_paid_service_order(
        create_user("kupujacy-2@example.com"), school, service_name="Jazda próbna"
    )
    assert unfiled.branch is None
    SchoolServiceOrder.objects.filter(pk=filed.pk).update(branch=other_branch)

    listed = authenticated_client(reader.user).get(ORDERS_URL.format(uuid=school.uuid))
    assert listed.status_code == 200
    assert {row["uuid"] for row in listed.data["orders"]} == {str(unfiled.uuid)}

    detail = authenticated_client(reader.user).get(
        ORDER_URL.format(uuid=school.uuid, order=filed.uuid)
    )
    assert detail.status_code == 404


def test_the_theory_instructor_picker_offers_only_staff_within_the_planner_s_reach():
    school, default_branch, other_branch = _school()
    planner = _member(school, "planner", [default_branch])
    near = _member(school, "near", [default_branch], INSTRUCTOR_WORK_PERMISSIONS)
    far = _member(school, "far", [other_branch], INSTRUCTOR_WORK_PERMISSIONS)
    client = authenticated_client(planner.user)

    options = client.get(INSTRUCTOR_OPTIONS_URL.format(uuid=school.uuid))
    assert options.status_code == 200
    assert {option["uuid"] for option in options.data} == {
        str(planner.user.uuid),
        str(near.user.uuid),
    }

    pinned = client.post(
        SESSIONS_URL.format(uuid=school.uuid),
        {
            "topic": "Znaki drogowe",
            "location": "Sala 2",
            "startsAt": "2026-10-05T16:00:00Z",
            "endsAt": "2026-10-05T18:00:00Z",
            "instructorUuid": str(far.user.uuid),
        },
        format="json",
    )
    assert pinned.status_code == 404


def test_a_branch_member_left_without_branches_sees_only_the_unfiled_rows():
    """An empty branch assignment is "none", never "all": such a member keeps
    the rows nobody filed and loses the rest, on every model the selector
    guards (the office task stands in for the three, they share it)."""
    school, default_branch, _other_branch = _school()
    nobody = _member(school, "nobody", [])
    everyone = _member(school, "everyone", [], scope=SchoolStaffDataScope.SCHOOL)
    OfficeTask.objects.create(
        school=school, branch=default_branch, title="Z oddziałem", created_by=everyone.user
    )
    unfiled = OfficeTask.objects.create(
        school=school, title="Bez oddziału", created_by=everyone.user
    )

    listed = authenticated_client(nobody.user).get(TASKS_URL.format(uuid=school.uuid))

    assert listed.status_code == 200
    assert {row["uuid"] for row in listed.data["tasks"]} == {str(unfiled.uuid)}
