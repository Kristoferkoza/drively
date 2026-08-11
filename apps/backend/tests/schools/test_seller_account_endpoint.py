"""The panel side of seller onboarding (L26-PAY-02).

The school reads its own billing state and submits its company data. What these
tests really guard is the boundary: the identifier in the URL must never reach a
school the caller does not belong to, and reading is not the same permission as
submitting.
"""

import pytest
from rest_framework.test import APIClient

from apps.payments.seller_accounts import approve_school_seller_account
from apps.schools.models import SchoolStaffMembership
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db

VALID_COMPANY_DATA = {
    "taxId": "527-255-95-28",
    "registryId": "123456785",
    "bankAccount": "PL17 1050 1445 1000 0000 9876 5430",
}


def seller_account_url(school):
    return f"/api/v1/schools/memberships/{school.uuid}/finances/seller-account/"


def make_manager(school, email="seller-manager@example.com", **permissions):
    manager = create_user(email)
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions={"canManageFinances": True, **permissions},
        categories=["B"],
    )
    return manager


def test_submitting_company_data_puts_the_school_in_the_queue_to_approve():
    school = create_school("OSK Onboarding")
    manager = make_manager(school)

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.put(seller_account_url(school), VALID_COMPANY_DATA, format="json")

    assert response.status_code == 200, response.content
    # Normalised on the way in, so the panel shows what the bank would read.
    assert response.data["taxId"] == "5272559528"
    assert response.data["bankAccount"] == "PL17105014451000000098765430"
    assert response.data["onboardingStatus"] == "PENDING"
    # Submitting is not approving, and the panel is told so in one field.
    assert response.data["canSell"] is False
    assert response.data["companyDataSubmittedAt"] is not None


def test_a_number_with_a_typo_comes_back_as_a_field_error():
    school = create_school("OSK Literowka")
    manager = make_manager(school, email="typo-manager@example.com")

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.put(
        seller_account_url(school),
        {**VALID_COMPANY_DATA, "taxId": "5272559527"},
        format="json",
    )

    assert response.status_code == 400
    assert "taxId" in response.data


def test_reading_shows_whether_the_school_may_sell():
    school = create_school("OSK Zatwierdzona")
    approve_school_seller_account(school)
    viewer = create_user("seller-viewer@example.com")
    SchoolStaffMembership.objects.create(
        user=viewer,
        school=school,
        permissions={"canViewFinances": True},
        categories=["B"],
    )

    client = APIClient()
    client.force_authenticate(user=viewer)

    response = client.get(seller_account_url(school))

    assert response.status_code == 200
    assert response.data["canSell"] is True
    assert response.data["statusLabel"] == "Aktywne"


def test_viewing_finances_is_not_enough_to_submit():
    school = create_school("OSK Tylko Podglad")
    viewer = create_user("submit-viewer@example.com")
    SchoolStaffMembership.objects.create(
        user=viewer,
        school=school,
        permissions={"canViewFinances": True},
        categories=["B"],
    )

    client = APIClient()
    client.force_authenticate(user=viewer)

    response = client.put(seller_account_url(school), VALID_COMPANY_DATA, format="json")

    assert response.status_code == 403


def test_one_school_cannot_reach_another_schools_billing_account():
    mine = create_school("OSK Moja")
    other = create_school("OSK Obca")
    manager = make_manager(mine, email="cross-school@example.com")

    client = APIClient()
    client.force_authenticate(user=manager)

    # 404 rather than 403, the same answer the rest of the panel gives: a school
    # the caller has no membership in is a school that does not exist as far as
    # they are concerned, so the status code does not confirm it is there.
    assert client.get(seller_account_url(other)).status_code == 404
    assert (
        client.put(seller_account_url(other), VALID_COMPANY_DATA, format="json").status_code == 404
    )


def test_an_anonymous_caller_gets_nothing():
    school = create_school("OSK Anonim")

    response = APIClient().get(seller_account_url(school))

    assert response.status_code == 401
