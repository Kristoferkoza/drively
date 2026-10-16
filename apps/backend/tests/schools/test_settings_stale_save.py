"""A school settings save from a page read before a colleague's save is refused instead of
undoing it; one token on the school row covers all three sections.
"""

import pytest

from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user

pytestmark = pytest.mark.django_db


def _settings_setup():
    school = create_school("OSK Stale settings")
    manager = create_user("stale-settings-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    url = f"/api/v1/schools/memberships/{school.uuid}/settings/"
    return authenticated_client(manager), url, school


@pytest.mark.parametrize(
    ("section", "first", "second"),
    [
        ("data", {"name": "OSK Pierwsza", "city": "Kraków"}, {"name": "OSK Druga", "city": "Łódź"}),
        ("organization", {"registryNumber": "111"}, {"registryNumber": "222"}),
        ("preferences", {"cancellationPolicyHours": 12}, {"cancellationPolicyHours": 48}),
    ],
    ids=["data", "organization", "preferences"],
)
def test_a_second_settings_save_from_the_same_read_is_refused(section, first, second):
    client, url, _school = _settings_setup()
    token = client.get(url).data["updatedAt"]

    accepted = client.patch(url, {section: first, "expectedUpdatedAt": token}, format="json")
    refused = client.patch(url, {section: second, "expectedUpdatedAt": token}, format="json")

    assert accepted.status_code == 200
    assert refused.status_code == 409
    assert refused.data["codes"] == "stale_write"
    after = client.get(url).data[section]
    assert all(after[field] == value for field, value in first.items())


def test_the_save_answer_carries_the_token_for_the_next_save():
    client, url, _school = _settings_setup()
    token = client.get(url).data["updatedAt"]

    saved = client.patch(
        url, {"organization": {"registryNumber": "111"}, "expectedUpdatedAt": token}, format="json"
    )
    again = client.patch(
        url,
        {"organization": {"registryNumber": "222"}, "expectedUpdatedAt": saved.data["updatedAt"]},
        format="json",
    )

    assert again.status_code == 200


def test_a_settings_save_without_a_token_keeps_the_old_contract():
    client, url, school = _settings_setup()

    response = client.patch(url, {"organization": {"registryNumber": "333"}}, format="json")

    assert response.status_code == 200
    school.refresh_from_db()
    assert school.registry_number == "333"


def test_a_token_alone_is_not_a_settings_save():
    client, url, _school = _settings_setup()
    token = client.get(url).data["updatedAt"]

    response = client.patch(url, {"expectedUpdatedAt": token}, format="json")

    assert response.status_code == 400
    assert response.data["codes"] == {"nonFieldErrors": ["settings_missing"]}
