"""The panel side of seller onboarding: the URL identifier never reaches a school the caller
does not belong to, and reading is a different permission from submitting.
"""

import pytest
from rest_framework.test import APIClient

from apps.payments.models import PaymentSellerAccount
from apps.payments.seller_accounts import approve_school_seller_account
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

VALID_COMPANY_DATA = {
    "taxId": "527-255-95-28",
    "registryId": "123456785",
    "bankAccount": "PL17 1050 1445 1000 0000 9876 5430",
}


@pytest.fixture(autouse=True)
def marketplace_on(settings):
    """Seller onboarding belongs to the marketplace, which is off in the pilot."""
    settings.FEATURE_MARKETPLACE = True


def seller_account_url(school):
    return f"/api/v1/schools/memberships/{school.uuid}/finances/seller-account/"


def make_manager(school, email="seller-manager@example.com", **permissions):
    manager = create_user(email)
    create_membership(
        manager,
        school,
        {"canManageFinances": True, **permissions},
        categories=["B"],
    )
    return manager


def test_submitting_company_data_puts_the_school_in_the_queue_to_approve():
    school = create_school("OSK Onboarding")
    manager = make_manager(school)

    client = authenticated_client(manager)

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

    client = authenticated_client(manager)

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
    create_membership(viewer, school, {"canViewFinances": True}, categories=["B"])

    client = authenticated_client(viewer)

    response = client.get(seller_account_url(school))

    assert response.status_code == 200
    assert response.data["canSell"] is True
    assert response.data["statusLabel"] == "Aktywne"


def test_viewing_finances_is_not_enough_to_submit():
    school = create_school("OSK Tylko Podglad")
    viewer = create_user("submit-viewer@example.com")
    create_membership(viewer, school, {"canViewFinances": True}, categories=["B"])

    client = authenticated_client(viewer)

    response = client.put(seller_account_url(school), VALID_COMPANY_DATA, format="json")

    assert response.status_code == 403


def test_one_school_cannot_reach_another_schools_billing_account():
    mine = create_school("OSK Moja")
    other = create_school("OSK Obca")
    manager = make_manager(mine, email="cross-school@example.com")

    client = authenticated_client(manager)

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


def test_the_route_is_gone_while_the_marketplace_is_off(settings):
    settings.FEATURE_MARKETPLACE = False
    school = create_school("OSK Pilot")
    client = authenticated_client(make_manager(school, email="pilot-manager@example.com"))

    assert client.get(seller_account_url(school)).status_code == 404
    assert (
        client.put(seller_account_url(school), VALID_COMPANY_DATA, format="json").status_code == 404
    )
    # Before authentication, so the flag leaves no 401 that confirms the route exists.
    assert APIClient().get(seller_account_url(school)).status_code == 404
    assert not PaymentSellerAccount.objects.exists()


def test_reading_before_any_submission_shows_the_start_and_creates_nothing():
    school = create_school("OSK Nowa")
    viewer = create_user("first-look@example.com")
    create_membership(viewer, school, {"canViewFinances": True}, categories=["B"])

    response = authenticated_client(viewer).get(seller_account_url(school))

    assert response.status_code == 200
    assert response.data["status"] == "NEEDS_VERIFICATION"
    assert response.data["onboardingStatus"] == "NOT_STARTED"
    assert response.data["canSell"] is False
    assert response.data["taxId"] == ""
    assert not PaymentSellerAccount.objects.exists()
