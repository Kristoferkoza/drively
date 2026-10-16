"""A save from an out-of-date staff card is refused instead of undoing a colleague's edit."""

import pytest

from apps.schools.models import Branch, SchoolStaffDataScope
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user

pytestmark = pytest.mark.django_db

CERTIFICATES = {
    "medicalExamValidUntil": "2027-01-15",
    "psychologicalExamValidUntil": None,
    "instructorLicenceValidUntil": None,
}
TEACHING = {"categories": ["B"], "instructorRecordNumber": "00123/2026"}
PERMISSIONS = {"permissions": OFFICE_WORK_PERMISSIONS}


def _setup():
    school = create_school()
    admin = create_user("stale-card-admin@example.com")
    create_membership(admin, school, MANAGER_WORK_PERMISSIONS)
    # School-wide, or granting office keys trips the scope contradiction check first.
    target = create_membership(
        create_user("stale-card-colleague@example.com"),
        school,
        EMPTY_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    return authenticated_client(admin), school, target


def _url(school, target, section):
    return f"/api/v1/schools/memberships/{school.uuid}/staff/{target.user.uuid}/{section}/"


def _card_token(client, school, target):
    response = client.get(_url(school, target, "").rstrip("/") + "/")
    assert response.status_code == 200
    return response.data["updatedAt"]


@pytest.mark.parametrize(
    ("section", "first", "second"),
    [
        ("certificates", CERTIFICATES, {**CERTIFICATES, "medicalExamValidUntil": None}),
        ("teaching", TEACHING, {**TEACHING, "categories": ["A"]}),
        ("permissions", PERMISSIONS, {"permissions": EMPTY_WORK_PERMISSIONS}),
    ],
    ids=["certificates", "teaching", "permissions"],
)
def test_a_second_save_from_the_same_read_is_refused(section, first, second):
    client, school, target = _setup()
    token = _card_token(client, school, target)

    accepted = client.patch(
        _url(school, target, section), {**first, "expectedUpdatedAt": token}, format="json"
    )
    refused = client.patch(
        _url(school, target, section), {**second, "expectedUpdatedAt": token}, format="json"
    )

    assert accepted.status_code == 200
    assert refused.status_code == 409
    assert refused.data["codes"] == "stale_write"


def test_a_fresh_read_saves_and_no_token_keeps_the_old_contract():
    client, school, target = _setup()
    client.patch(_url(school, target, "certificates"), CERTIFICATES, format="json")

    fresh = client.patch(
        _url(school, target, "teaching"),
        {**TEACHING, "expectedUpdatedAt": _card_token(client, school, target)},
        format="json",
    )
    untokened = client.patch(_url(school, target, "permissions"), PERMISSIONS, format="json")

    assert fresh.status_code == 200
    assert untokened.status_code == 200


def test_a_refused_permissions_save_leaves_the_colleagues_map():
    client, school, target = _setup()
    token = _card_token(client, school, target)
    client.patch(
        _url(school, target, "permissions"),
        {**PERMISSIONS, "expectedUpdatedAt": token},
        format="json",
    )
    target.refresh_from_db()
    narrowed = target.permissions

    client.patch(
        _url(school, target, "permissions"),
        {"permissions": EMPTY_WORK_PERMISSIONS, "expectedUpdatedAt": token},
        format="json",
    )

    target.refresh_from_db()
    assert target.permissions == narrowed


def test_a_branch_only_edit_moves_the_card_token():
    client, school, target = _setup()
    first = Branch.objects.create(school=school, name="Praga")
    second = Branch.objects.create(school=school, name="Wola")
    reach = {"dataScope": SchoolStaffDataScope.BRANCHES}
    client.patch(
        _url(school, target, "permissions"),
        {**reach, "branchUuids": [str(first.uuid)]},
        format="json",
    )
    token = _card_token(client, school, target)

    client.patch(
        _url(school, target, "permissions"),
        {**reach, "branchUuids": [str(second.uuid)]},
        format="json",
    )
    stale = client.patch(
        _url(school, target, "permissions"),
        {**reach, "branchUuids": [str(first.uuid)], "expectedUpdatedAt": token},
        format="json",
    )

    assert stale.status_code == 409
    assert list(target.branches.values_list("uuid", flat=True)) == [second.uuid]
