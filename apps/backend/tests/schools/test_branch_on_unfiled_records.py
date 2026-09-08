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
from apps.schools.models import (
    Branch,
    OfficeTask,
    SchoolServiceOrder,
    SchoolVehicle,
    StudentLead,
)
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


def test_an_office_of_two_branches_files_its_task_where_it_says():
    """QA-44: filing by the creator's home branch answers the school default
    once a member has more than one, which for a branch-scoped office is a
    branch outside their own reach. They could not see the task they had just
    created, and closing it answered 404."""
    school, _default_branch, other_branch = _school()
    # Neither branch is the school default, which is what makes the old filing
    # visible: it answered the default, a branch this office cannot reach, so
    # the task vanished from their own list and closing it answered 404.
    second_branch = Branch.objects.create(school=school, name="Nowa Huta")
    both = _member(school, "both-branches", [other_branch, second_branch])
    client = authenticated_client(both.user)

    created = client.post(
        TASKS_URL.format(uuid=school.uuid),
        {"title": "Zamówić tablice", "branchUuid": str(other_branch.uuid)},
        format="json",
    )

    assert created.status_code == 201
    filed = OfficeTask.objects.get(title="Zamówić tablice")
    assert filed.branch == other_branch
    assert str(filed.uuid) in {row["uuid"] for row in created.data["tasks"]}

    closed = client.patch(
        TASK_URL.format(uuid=school.uuid, task=filed.uuid), {"done": True}, format="json"
    )
    assert closed.status_code == 200


def test_an_office_of_two_branches_is_asked_which_branch():
    """The field is required exactly when there is a choice to make, and a
    branch outside the office's reach is refused rather than filed."""
    school, default_branch, other_branch = _school()
    both = _member(school, "both-asked", [default_branch, other_branch])
    outsider_branch = Branch.objects.create(school=school, name="Krowodrza")
    client = authenticated_client(both.user)

    unanswered = client.post(
        TASKS_URL.format(uuid=school.uuid), {"title": "Bez oddziału"}, format="json"
    )
    assert unanswered.status_code == 400
    assert "branchUuid" in unanswered.data

    out_of_reach = client.post(
        TASKS_URL.format(uuid=school.uuid),
        {"title": "Cudzy oddział", "branchUuid": str(outsider_branch.uuid)},
        format="json",
    )
    assert out_of_reach.status_code == 400
    assert not OfficeTask.objects.filter(title__in=["Bez oddziału", "Cudzy oddział"]).exists()


def test_an_office_of_two_branches_files_its_vehicle_where_it_says():
    """QA-46: the fourth caller of the class QA-30 settled. Filing by the
    creator's home branch answers the school default once a member has more
    than one, so a branch-scoped office did not see on its own fleet list the
    vehicle it had just added."""
    school, _default_branch, other_branch = _school()
    second_branch = Branch.objects.create(school=school, name="Nowa Huta")
    both = _member(school, "vehicles-both", [other_branch, second_branch])
    client = authenticated_client(both.user)
    url = f"/api/v1/schools/memberships/{school.uuid}/vehicles/"

    created = client.post(
        url,
        {
            "brand": "Toyota",
            "model": "Yaris",
            "year": 2025,
            "registrationNumber": "WA QA46 1",
            "licenseCategory": "B",
            "branchUuid": str(other_branch.uuid),
        },
        format="json",
    )

    assert created.status_code == 201
    vehicle = SchoolVehicle.objects.get(registration_number="WA QA46 1")
    assert vehicle.branch == other_branch

    listed = client.get(url)
    assert listed.status_code == 200
    assert "WA QA46 1" in {item["registrationNumber"] for item in listed.data}


def test_an_office_of_two_branches_is_asked_which_branch_for_a_vehicle():
    school, _default_branch, other_branch = _school()
    second_branch = Branch.objects.create(school=school, name="Podgórze Wschód")
    both = _member(school, "vehicles-asked", [other_branch, second_branch])
    outsider_branch = Branch.objects.create(school=school, name="Krowodrza")
    client = authenticated_client(both.user)
    url = f"/api/v1/schools/memberships/{school.uuid}/vehicles/"
    payload = {
        "brand": "Kia",
        "model": "Rio",
        "year": 2024,
        "licenseCategory": "B",
    }

    unanswered = client.post(url, {**payload, "registrationNumber": "WA QA46 2"}, format="json")
    assert unanswered.status_code == 400
    assert "branchUuid" in unanswered.data

    out_of_reach = client.post(
        url,
        {
            **payload,
            "registrationNumber": "WA QA46 3",
            "branchUuid": str(outsider_branch.uuid),
        },
        format="json",
    )
    assert out_of_reach.status_code == 400
    assert not SchoolVehicle.objects.filter(
        registration_number__in=["WA QA46 2", "WA QA46 3"]
    ).exists()


def test_editing_a_vehicle_refuses_to_move_it_between_branches():
    """The write serializer is shared with the create, so it accepts the key.
    Accepting it here and dropping it would answer 200 to a request that did
    not happen (QA-46 review)."""
    school, _default_branch, other_branch = _school()
    second_branch = Branch.objects.create(school=school, name="Bronowice")
    both = _member(school, "vehicles-move", [other_branch, second_branch])
    client = authenticated_client(both.user)
    url = f"/api/v1/schools/memberships/{school.uuid}/vehicles/"
    created = client.post(
        url,
        {
            "brand": "Skoda",
            "model": "Fabia",
            "year": 2024,
            "registrationNumber": "WA QA46 4",
            "licenseCategory": "B",
            "branchUuid": str(other_branch.uuid),
        },
        format="json",
    )
    assert created.status_code == 201
    vehicle = SchoolVehicle.objects.get(registration_number="WA QA46 4")

    moved = client.patch(
        f"{url}{vehicle.uuid}/",
        {
            "brand": "Skoda",
            "model": "Fabia",
            "year": 2024,
            "registrationNumber": "WA QA46 4",
            "licenseCategory": "B",
            "branchUuid": str(second_branch.uuid),
        },
        format="json",
    )

    assert moved.status_code == 400
    assert "branchUuid" in moved.data
    vehicle.refresh_from_db()
    assert vehicle.branch == other_branch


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
