"""The declaration both clients draw the access card from.

Emitted rather than shipped with each client: a client carrying its own copy of
the grouping is a second statement of the policy, and a drifted copy draws a
checkbox that does not match the gate behind it.
"""

import pytest

from apps.schools import permissions as perms
from apps.schools.models.choices import SchoolStaffDataScope
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user

pytestmark = pytest.mark.django_db

CATALOG_URL = "/api/v1/schools/memberships/{uuid}/staff/permission-catalog/"


def _admin(school):
    return create_membership(
        create_user("catalog-admin@example.com"),
        school,
        perms.OWNER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.SCHOOL,
    )


def test_the_catalog_describes_every_group_pair_and_flag():
    school = create_school("OSK Katalog")
    admin = _admin(school)

    response = authenticated_client(admin.user).get(CATALOG_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    groups = response.data["groups"]
    assert [group["key"] for group in groups] == [
        group["key"] for group in perms.WORK_PERMISSION_GROUPS
    ]

    described = []
    for group in groups:
        for pair in group["pairs"]:
            described.extend([pair["viewKey"], pair["manageKey"]])
        described.extend(flag["key"] for flag in group["flags"])

    assert sorted(described) == sorted(perms.WORK_PERMISSION_KEYS)
    assert len(described) == len(set(described))


def test_every_control_carries_a_label_the_panel_can_render():
    school = create_school("OSK Katalog Etykiety")
    admin = _admin(school)

    response = authenticated_client(admin.user).get(CATALOG_URL.format(uuid=school.uuid))

    for group in response.data["groups"]:
        assert group["label"].strip()
        for pair in group["pairs"]:
            assert pair["label"].strip()
        for flag in group["flags"]:
            assert flag["label"].strip()


def test_the_catalog_names_the_deliberate_implications():
    school = create_school("OSK Katalog Implikacje")
    admin = _admin(school)

    response = authenticated_client(admin.user).get(CATALOG_URL.format(uuid=school.uuid))

    implications = response.data["implications"]
    assert implications
    teaching = [item for item in implications if item["when"] == "canTeachLessons"]
    assert {item["group"] for item in teaching} == {"lesson_documentation", "students"}
    assert all(item["via"] == "Prowadzenie zajęć" for item in teaching)


def test_the_catalog_is_closed_to_somebody_who_cannot_edit_permissions():
    school = create_school("OSK Katalog Bez Uprawnien")
    instructor = create_membership(
        create_user("catalog-instructor@example.com"),
        school,
        perms.INSTRUCTOR_WORK_PERMISSIONS,
    )

    response = authenticated_client(instructor.user).get(CATALOG_URL.format(uuid=school.uuid))

    assert response.status_code == 403
