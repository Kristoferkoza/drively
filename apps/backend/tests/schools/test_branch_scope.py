import pytest
from rest_framework.test import APIClient

from apps.schools.models import Branch, SchoolStaffMembership, SchoolVehicle
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.selectors.branch_scope import apply_branch_scope
from apps.schools.services.branches import ensure_default_branch
from tests.helpers.schools import create_school, create_user, get_category

pytestmark = pytest.mark.django_db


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


def _branch_limited_membership(school, branches, email):
    membership = SchoolStaffMembership.objects.create(
        user=create_user(email),
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
        all_branches=False,
    )
    membership.branches.set(branches)
    return membership


# --- apply_branch_scope helper ----------------------------------------------


def test_apply_branch_scope_is_noop_for_all_branches():
    school = create_school("OSK All")
    default_branch = ensure_default_branch(school)
    other_branch = Branch.objects.create(school=school, name="Podgórze")
    _vehicle(school, default_branch, "KR ALL 1")
    _vehicle(school, other_branch, "KR ALL 2")
    membership = SchoolStaffMembership.objects.create(
        user=create_user("all-branches@example.com"),
        school=school,
        all_branches=True,
    )

    scoped = apply_branch_scope(SchoolVehicle.objects.filter(school=school), membership)

    assert scoped.count() == 2


def test_apply_branch_scope_limits_to_assigned_branches():
    school = create_school("OSK Limited")
    default_branch = ensure_default_branch(school)
    other_branch = Branch.objects.create(school=school, name="Podgórze")
    own = _vehicle(school, other_branch, "KR OWN")
    _vehicle(school, default_branch, "KR HIDDEN")
    membership = _branch_limited_membership(school, [other_branch], "limited@example.com")

    scoped = apply_branch_scope(SchoolVehicle.objects.filter(school=school), membership)

    assert list(scoped) == [own]


def test_apply_branch_scope_without_branches_is_fail_closed():
    school = create_school("OSK Empty scope")
    default_branch = ensure_default_branch(school)
    _vehicle(school, default_branch, "KR EMPTY")
    membership = SchoolStaffMembership.objects.create(
        user=create_user("no-branches@example.com"),
        school=school,
        all_branches=False,
    )

    scoped = apply_branch_scope(SchoolVehicle.objects.filter(school=school), membership)

    assert scoped.count() == 0


# --- vehicles reference module (API) ----------------------------------------


def test_vehicle_list_respects_branch_scope():
    school = create_school("OSK Scope API")
    default_branch = ensure_default_branch(school)
    other_branch = Branch.objects.create(school=school, name="Podgórze")
    own = _vehicle(school, other_branch, "KR OWN")
    _vehicle(school, default_branch, "KR OTHER")
    membership = _branch_limited_membership(school, [other_branch], "scope-list@example.com")

    client = APIClient()
    client.force_authenticate(user=membership.user)
    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/vehicles/")

    assert response.status_code == 200
    assert {row["registrationNumber"] for row in response.data} == {own.registration_number}


def test_all_branches_member_sees_whole_school_vehicles():
    school = create_school("OSK Regresja")
    default_branch = ensure_default_branch(school)
    other_branch = Branch.objects.create(school=school, name="Podgórze")
    _vehicle(school, default_branch, "KR A")
    _vehicle(school, other_branch, "KR B")
    member = create_user("regression-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=member,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
        all_branches=True,
    )

    client = APIClient()
    client.force_authenticate(user=member)
    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/vehicles/")

    assert response.status_code == 200
    assert len(response.data) == 2


def test_vehicle_detail_hidden_for_other_branch():
    school = create_school("OSK Detail scope")
    default_branch = ensure_default_branch(school)
    other_branch = Branch.objects.create(school=school, name="Podgórze")
    hidden = _vehicle(school, default_branch, "KR HIDDEN")
    membership = _branch_limited_membership(school, [other_branch], "detail-scope@example.com")

    client = APIClient()
    client.force_authenticate(user=membership.user)
    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/vehicles/{hidden.uuid}/")

    assert response.status_code == 404


def test_created_vehicle_lands_in_branch_limited_creators_branch():
    """A branch-limited creator's new vehicle belongs to their own branch, so
    it stays visible to them (closes the create-then-invisible gap)."""
    school = create_school("OSK Create scope")
    ensure_default_branch(school)
    branch = Branch.objects.create(school=school, name="Podgórze")
    membership = _branch_limited_membership(school, [branch], "creator@example.com")

    client = APIClient()
    client.force_authenticate(user=membership.user)
    create = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/vehicles/",
        {"brand": "Toyota", "model": "Corolla", "year": 2024, "licenseCategory": "B"},
        format="json",
    )

    assert create.status_code == 201
    vehicle = SchoolVehicle.objects.get(uuid=create.data["uuid"])
    assert vehicle.branch == branch

    listing = client.get(f"/api/v1/schools/memberships/{school.uuid}/vehicles/")
    assert {row["uuid"] for row in listing.data} == {str(vehicle.uuid)}


def test_created_vehicle_defaults_to_school_default_branch_for_all_branches_creator():
    school = create_school("OSK Create default")
    default_branch = ensure_default_branch(school)
    member = create_user("all-creator@example.com")
    SchoolStaffMembership.objects.create(
        user=member,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
        all_branches=True,
    )

    client = APIClient()
    client.force_authenticate(user=member)
    create = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/vehicles/",
        {"brand": "Toyota", "model": "Corolla", "year": 2024, "licenseCategory": "B"},
        format="json",
    )

    assert create.status_code == 201
    vehicle = SchoolVehicle.objects.get(uuid=create.data["uuid"])
    assert vehicle.branch == default_branch
