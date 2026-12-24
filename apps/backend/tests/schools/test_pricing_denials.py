"""The price list is read with `pricing:view`, written with `pricing:manage`, and answers nobody
from outside the school.
"""

import pytest

from apps.schools.models import SchoolCourseOffer, SchoolStaffMembershipStatus
from apps.schools.permissions import OWNER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user, get_category

pytestmark = pytest.mark.django_db


def _offer(school, code="B"):
    return SchoolCourseOffer.objects.create(
        school=school, category=get_category(code), name="Kurs podstawowy", base_price=3200
    )


def _client(who, school):
    user = create_user(f"pricing-denial-{who}@example.com")
    if who == "stranger":
        create_membership(user, create_school("OSK Cennik Obok"), OWNER_WORK_PERMISSIONS)
    elif who == "suspended":
        create_membership(
            user, school, OWNER_WORK_PERMISSIONS, status=SchoolStaffMembershipStatus.SUSPENDED
        )
    elif who == "viewer":
        create_membership(user, school, {"canViewPricing": True})
    else:
        create_membership(user, school, {"canViewStudents": True})
    return authenticated_client(user)


def _requests(client, school, offer):
    offers = f"/api/v1/schools/memberships/{school.uuid}/course-offers/"
    one = f"{offers}{offer.uuid}/"
    return {
        "list": lambda: client.get(offers),
        "read": lambda: client.get(one),
        "edit": lambda: client.patch(one, {"basePrice": 1}, format="json"),
        "delete": lambda: client.delete(one),
        "deactivate": lambda: client.post(f"{one}deactivate/"),
    }


@pytest.mark.parametrize(
    ("who", "action", "expected"),
    [
        *[("stranger", action, 404) for action in ("list", "read", "edit", "delete", "deactivate")],
        *[("suspended", action, 404) for action in ("list", "read", "edit", "deactivate")],
        *[("no-pricing", action, 403) for action in ("list", "read", "edit", "deactivate")],
        *[("viewer", action, 403) for action in ("edit", "delete", "deactivate")],
    ],
)
def test_the_price_list_refuses_whoever_may_not_open_it(who, action, expected):
    school = create_school("OSK Cennik Odmowa")
    offer = _offer(school)

    response = _requests(_client(who, school), school, offer)[action]()

    assert response.status_code == expected, response.content
    offer.refresh_from_db()
    assert offer.base_price == 3200
    assert offer.is_active is True


def test_an_offer_of_another_school_is_not_found_under_ones_own_address():
    school = create_school("OSK Cennik Adres")
    foreign = _offer(create_school("OSK Cennik Cudzy"))
    manager = create_user("pricing-own-address@example.com")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    requests = _requests(authenticated_client(manager), school, foreign)

    for action in ("read", "edit", "delete", "deactivate"):
        assert requests[action]().status_code == 404
    foreign.refresh_from_db()
    assert foreign.base_price == 3200


@pytest.mark.parametrize(
    ("payload", "field"),
    [
        ({"basePrice": 3_000_000_000}, "basePrice"),
        ({"variants": [{"price": 3300, "theoryHours": 30, "practiceHours": 30}]}, "variants"),
    ],
)
def test_a_write_the_columns_cannot_hold_is_a_field_error(payload, field):
    school = create_school("OSK Cennik Granice")
    offer = _offer(school)
    manager = create_user("pricing-limits@example.com")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)

    response = authenticated_client(manager).patch(
        f"/api/v1/schools/memberships/{school.uuid}/course-offers/{offer.uuid}/",
        payload,
        format="json",
    )

    assert response.status_code == 400
    assert field in response.data
    offer.refresh_from_db()
    assert offer.base_price == 3200
    assert not offer.variants.exists()
