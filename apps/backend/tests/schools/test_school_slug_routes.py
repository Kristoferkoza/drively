"""Panel routes addressed by school slug (L26-STD-03).

The slug is what the web address bar carries; the uuid is what mobile already
stores. Both must reach the same school, and neither may reach a school the
user is not a member of.
"""

import pytest
from rest_framework.test import APIClient

from apps.schools.models import SchoolStaffMembership
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db


def _member(email="slug-routes@example.com", school_name="OSK Łódź Centrum"):
    user = create_user(email)
    school = create_school(school_name)
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = APIClient()
    client.force_authenticate(user=user)
    return client, school


def test_slug_and_uuid_reach_the_same_school():
    client, school = _member()

    by_slug = client.get(f"/api/v1/schools/memberships/{school.slug}/")
    by_uuid = client.get(f"/api/v1/schools/memberships/{school.uuid}/")

    assert by_slug.status_code == 200
    assert by_uuid.status_code == 200
    assert by_slug.data["uuid"] == by_uuid.data["uuid"]
    assert by_slug.data["slug"] == school.slug


def test_membership_payload_carries_the_slug_the_web_routes_on():
    client, school = _member()

    response = client.get("/api/v1/schools/memberships/")

    assert response.status_code == 200
    assert [entry["slug"] for entry in response.data] == [school.slug]
    # "Łódź" has no NFKD decomposition, so a slug without the manual map would
    # silently drop the first letter and the route would 404.
    assert school.slug.startswith("osk-lodz")


def test_foreign_school_slug_is_a_404_not_data():
    client, _ = _member()
    foreign = create_school("OSK Obca")

    response = client.get(f"/api/v1/schools/memberships/{foreign.slug}/")

    assert response.status_code == 404


def test_unknown_slug_is_a_404():
    client, _ = _member()

    response = client.get("/api/v1/schools/memberships/nie-ma-takiej-szkoly/")

    assert response.status_code == 404
