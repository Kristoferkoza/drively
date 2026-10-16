"""A vehicle, course offer, offer variant or service save from a form read before a colleague's
save is refused instead of undoing it.
"""

import pytest

from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    get_category,
)

pytestmark = pytest.mark.django_db

OFFER = {
    "category": "B",
    "name": "Kurs podstawowy",
    "basePrice": 3300,
    "theoryHours": 30,
    "practiceHours": 30,
    "variants": [
        {"name": "Kurs standardowy", "price": 3300, "theoryHours": 30, "practiceHours": 30}
    ],
}


def _manager(slug):
    manager = create_user(f"stale-{slug}@example.com")
    school = create_school(f"OSK Stale {slug}")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    return authenticated_client(manager), f"/api/v1/schools/memberships/{school.uuid}", school


def _vehicle():
    client, base, school = _manager("vehicle")
    vehicle = create_vehicle(school, get_category("B"))
    url = f"{base}/vehicles/{vehicle.uuid}/"
    body = {
        "brand": "Toyota",
        "model": "Yaris",
        "year": 2025,
        "registrationNumber": vehicle.registration_number,
        "licenseCategory": "B",
    }
    return (
        client,
        url,
        client.get(url).data["updatedAt"],
        [{**body, "serviceNotes": note} for note in ("Pierwsza", "Druga")],
        lambda: client.get(url).data["serviceNotes"],
    )


def _offer(slug):
    client, base, _school = _manager(f"offer-{slug}")
    url = f"{base}/course-offers/{client.post(f'{base}/course-offers/', OFFER, format='json').data['uuid']}/"
    return client, url, client.get(url).data["updatedAt"]


def _offer_form():
    client, url, token = _offer("form")
    return (
        client,
        url,
        token,
        [{"name": name} for name in ("Kurs pierwszy", "Kurs drugi")],
        lambda: client.get(url).data["name"],
    )


def _offer_verification():
    client, url, token = _offer("verification")
    return (
        client,
        url,
        token,
        [
            {"priceSource": source, "scopeItems": [{"item": "INTERNAL_EXAM", "isIncluded": True}]}
            for source in ("PRICE_LIST", "PHONE_CONFIRMED")
        ],
        lambda: client.get(url).data["priceSource"],
    )


def _offer_variant():
    client, url, _token = _offer("variant")
    variant = client.get(url).data["variants"][0]
    variant_url = f"{url}variants/{variant['uuid']}/"
    return (
        client,
        variant_url,
        variant["updatedAt"],
        [{"name": name} for name in ("Wariant pierwszy", "Wariant drugi")],
        lambda: client.get(url).data["variants"][0]["name"],
    )


def _service():
    client, base, _school = _manager("service")
    created = client.post(
        f"{base}/services/", {"name": "Jazda doszkalająca", "standalonePrice": 200}, format="json"
    )
    url = f"{base}/services/{created.data['uuid']}/"
    return (
        client,
        url,
        created.data["updatedAt"],
        [{"name": name} for name in ("Jazda pierwsza", "Jazda druga")],
        lambda: client.get(url).data["name"],
    )


SAVES = [_vehicle, _offer_form, _offer_verification, _offer_variant, _service]
SAVE_IDS = ["vehicle", "offer-form", "offer-verification", "offer-variant", "service"]


@pytest.mark.parametrize("setup", SAVES, ids=SAVE_IDS)
def test_a_second_save_from_the_same_read_is_refused(setup):
    client, url, token, (first, second), stored = setup()
    expected = stored()

    accepted = client.patch(url, {**first, "expectedUpdatedAt": token}, format="json")
    after_first = stored()
    refused = client.patch(url, {**second, "expectedUpdatedAt": token}, format="json")

    assert accepted.status_code == 200, accepted.data
    assert after_first != expected
    assert refused.status_code == 409
    assert refused.data["codes"] == "stale_write"
    assert "zmienił się" in refused.data["detail"]
    assert stored() == after_first


@pytest.mark.parametrize("setup", SAVES, ids=SAVE_IDS)
def test_a_save_without_a_token_keeps_working(setup):
    client, url, _token, (first, second), stored = setup()

    client.patch(url, first, format="json")
    after_first = stored()
    response = client.patch(url, second, format="json")

    assert response.status_code == 200
    assert stored() != after_first


def test_a_vehicle_edit_opened_before_its_retirement_is_refused():
    """Otherwise the form's status field would quietly put the retired car back on the road."""
    client, url, token, (first, _second), _stored = _vehicle()

    retired = client.post(f"{url}deactivate/")
    stale = client.patch(url, {**first, "expectedUpdatedAt": token}, format="json")

    assert retired.status_code == 200
    assert stale.status_code == 409
    assert client.get(url).data["status"] == "RETIRED"


def test_a_variant_that_lost_the_default_mark_refuses_its_stale_form():
    """Otherwise the old form would quietly take the default back."""
    client, url, _token = _offer("default")
    # A variant write answers with the whole offer.
    first_uuid = client.get(url).data["variants"][0]["uuid"]
    first = client.patch(f"{url}variants/{first_uuid}/", {"isDefault": True}, format="json").data[
        "variants"
    ][0]
    written = client.post(
        f"{url}variants/",
        {"name": "Kurs przyspieszony", "price": 3600, "theoryHours": 30, "practiceHours": 30},
        format="json",
    ).data
    second = next(v for v in written["variants"] if v["name"] == "Kurs przyspieszony")

    moved = client.patch(f"{url}variants/{second['uuid']}/", {"isDefault": True}, format="json")
    stale = client.patch(
        f"{url}variants/{first['uuid']}/",
        {"isDefault": True, "expectedUpdatedAt": first["updatedAt"]},
        format="json",
    )

    assert moved.status_code == 200
    assert stale.status_code == 409
    defaults = [v["uuid"] for v in client.get(url).data["variants"] if v["isDefault"]]
    assert defaults == [second["uuid"]]


def test_a_vehicle_save_answer_carries_the_token_for_the_next_save():
    client, url, token, (first, second), stored = _vehicle()

    saved = client.patch(url, {**first, "expectedUpdatedAt": token}, format="json")
    again = client.patch(
        url, {**second, "expectedUpdatedAt": saved.data["updatedAt"]}, format="json"
    )

    assert again.status_code == 200
    assert stored() == "Druga"
