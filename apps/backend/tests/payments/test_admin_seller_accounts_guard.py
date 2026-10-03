"""The rules on the operator's seller account and payout writes, and the trail each write leaves."""

import pytest
from rest_framework.exceptions import ValidationError as DRFValidationError

from apps.payments.choices import (
    PaymentPayoutStatus,
    PaymentProvider,
    PaymentProviderEventType,
    PaymentSellerAccountStatus,
    PaymentSellerAccountType,
)
from apps.payments.models import PaymentProviderEvent, PaymentSellerAccount
from apps.payments.seller_accounts import (
    ensure_school_seller_account,
    get_school_seller_account_for_sale,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import approve_school_for_sale, create_school
from tests.payments.helpers import create_payment_admin_user

pytestmark = pytest.mark.django_db

SELLER_ACCOUNTS_URL = "/api/v1/payments/admin/seller-accounts/"
PAYOUTS_URL = "/api/v1/payments/admin/payouts/"


def _admin_client(email="seller-guard-admin@example.com"):
    return authenticated_client(create_payment_admin_user(email))


def _events(subject, event_type):
    return PaymentProviderEvent.objects.filter(
        event_type=event_type, payload__subjectUuid=str(subject.uuid)
    )


def _paid_payout(client, seller_account):
    response = client.post(
        PAYOUTS_URL,
        {
            "sellerAccountUuid": str(seller_account.uuid),
            "status": PaymentPayoutStatus.PAID,
            "periodStart": "2026-06-01",
            "periodEnd": "2026-06-30",
            "grossAmount": 12000,
            "platformFeeAmount": 1200,
            "providerFeeAmount": 300,
            "sellerAmount": 10500,
            "payoutAmount": 10500,
            "paidAt": "2026-07-02T10:00:00Z",
        },
        format="json",
    )
    assert response.status_code == 201, response.data
    return response.data["uuid"]


def test_approval_without_company_data_is_refused():
    seller_account = ensure_school_seller_account(create_school("OSK Bez Danych"))

    response = _admin_client().post(f"{SELLER_ACCOUNTS_URL}{seller_account.uuid}/approve/")

    assert response.status_code == 400
    assert response.data["codes"] == {"detail": "company_data_missing"}
    seller_account.refresh_from_db()
    assert seller_account.status == PaymentSellerAccountStatus.NEEDS_VERIFICATION


def test_approval_records_who_approved():
    school = create_school("OSK Zatwierdzana")
    approve_school_for_sale(school)
    seller_account = ensure_school_seller_account(school)
    seller_account.status = PaymentSellerAccountStatus.NEEDS_VERIFICATION
    seller_account.save(update_fields=["status"])

    response = _admin_client("approver@example.com").post(
        f"{SELLER_ACCOUNTS_URL}{seller_account.uuid}/approve/"
    )

    assert response.status_code == 200, response.data
    assert response.data["status"] == PaymentSellerAccountStatus.ACTIVE
    approval = _events(seller_account, PaymentProviderEventType.SELLER_ACCOUNT_APPROVED).latest(
        "created_at"
    )
    assert approval.payload["actorEmail"] == "approver@example.com"
    assert approval.payload["at"]


@pytest.mark.parametrize("method", ["post", "patch"])
def test_active_status_is_only_reached_through_approval(method):
    client = _admin_client()
    seller_account = ensure_school_seller_account(create_school("OSK Status"))
    if method == "post":
        response = client.post(
            SELLER_ACCOUNTS_URL,
            {
                "accountType": PaymentSellerAccountType.SCHOOL,
                "sourceType": "school",
                "sourceId": "school-guard-1",
                "displayName": "Szkoła Strażnik",
                "status": PaymentSellerAccountStatus.ACTIVE,
            },
            format="json",
        )
    else:
        response = client.patch(
            f"{SELLER_ACCOUNTS_URL}{seller_account.uuid}/",
            {"status": PaymentSellerAccountStatus.ACTIVE},
            format="json",
        )

    assert response.status_code == 400
    assert response.data["codes"] == {"status": ["approval_required"]}


def test_a_new_account_waits_for_verification_and_its_creation_is_recorded():
    response = _admin_client("creator@example.com").post(
        SELLER_ACCOUNTS_URL,
        {
            "accountType": PaymentSellerAccountType.SCHOOL,
            "sourceType": "school",
            "sourceId": "school-guard-2",
            "displayName": "Szkoła Nowa",
        },
        format="json",
    )

    assert response.status_code == 201, response.data
    assert response.data["status"] == PaymentSellerAccountStatus.NEEDS_VERIFICATION
    seller_account = PaymentSellerAccount.objects.get(uuid=response.data["uuid"])
    creation = _events(seller_account, PaymentProviderEventType.SELLER_ACCOUNT_CHANGED).get()
    assert creation.payload["actorEmail"] == "creator@example.com"
    assert creation.payload["changes"]["source_id"] == {
        "before": None,
        "after": "school-guard-2",
    }


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("sourceId", "another-school"),
        ("sourceType", "platform"),
        ("accountType", PaymentSellerAccountType.PLATFORM),
    ],
)
def test_the_account_owner_cannot_be_moved(field, value):
    seller_account = ensure_school_seller_account(create_school("OSK Właściciel"))

    response = _admin_client().patch(
        f"{SELLER_ACCOUNTS_URL}{seller_account.uuid}/", {field: value}, format="json"
    )

    assert response.status_code == 400
    assert response.data["codes"] == {field: ["seller_account_owner_immutable"]}


@pytest.mark.parametrize(
    "change",
    [{"providerAccountId": "acct_other_target"}, {"provider": PaymentProvider.PRZELEWY24}],
)
def test_a_new_split_target_takes_the_approval_away(change):
    school = create_school("OSK Nowy Cel")
    seller_account = approve_school_for_sale(school)

    response = _admin_client("split-editor@example.com").patch(
        f"{SELLER_ACCOUNTS_URL}{seller_account.uuid}/", change, format="json"
    )

    assert response.status_code == 200, response.data
    assert response.data["status"] == PaymentSellerAccountStatus.NEEDS_VERIFICATION
    with pytest.raises(DRFValidationError):
        get_school_seller_account_for_sale(school)
    edit = _events(seller_account, PaymentProviderEventType.SELLER_ACCOUNT_CHANGED).get()
    assert edit.payload["actorEmail"] == "split-editor@example.com"
    assert edit.payload["changes"]["status"] == {
        "before": PaymentSellerAccountStatus.ACTIVE,
        "after": PaymentSellerAccountStatus.NEEDS_VERIFICATION,
    }


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("status", PaymentPayoutStatus.FAILED),
        ("grossAmount", 1),
        ("payoutAmount", 1),
        ("periodStart", "2026-05-01"),
        ("paidAt", "2026-08-01T10:00:00Z"),
    ],
)
def test_a_paid_payout_keeps_its_money_period_and_status(field, value):
    client = _admin_client()
    seller_account = approve_school_for_sale(create_school("OSK Wypłata"))
    payout_uuid = _paid_payout(client, seller_account)

    response = client.patch(f"{PAYOUTS_URL}{payout_uuid}/", {field: value}, format="json")

    assert response.status_code == 400
    assert response.data["codes"] == {field: ["payout_paid_is_final"]}


def test_a_paid_payout_cannot_move_to_another_account():
    client = _admin_client()
    seller_account = approve_school_for_sale(create_school("OSK Wypłata Konto"))
    other_account = ensure_school_seller_account(create_school("OSK Inne Konto"))
    payout_uuid = _paid_payout(client, seller_account)

    response = client.patch(
        f"{PAYOUTS_URL}{payout_uuid}/",
        {"sellerAccountUuid": str(other_account.uuid)},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == {"sellerAccountUuid": ["payout_paid_is_final"]}


def test_a_paid_payout_still_takes_a_note_and_records_who_wrote_it():
    client = _admin_client("payout-note@example.com")
    seller_account = approve_school_for_sale(create_school("OSK Wypłata Notatka"))
    payout_uuid = _paid_payout(client, seller_account)

    response = client.patch(
        f"{PAYOUTS_URL}{payout_uuid}/", {"notes": "Potwierdzone wyciągiem."}, format="json"
    )

    assert response.status_code == 200, response.data
    payout_events = PaymentProviderEvent.objects.filter(
        event_type=PaymentProviderEventType.PAYOUT_CHANGED, payload__subjectUuid=payout_uuid
    ).order_by("created_at")
    assert [event.payload["actorEmail"] for event in payout_events] == [
        "payout-note@example.com",
        "payout-note@example.com",
    ]
    assert payout_events.last().payload["changes"] == {
        "notes": {"before": "", "after": "Potwierdzone wyciągiem."}
    }


def test_a_new_split_target_leaves_a_disabled_account_disabled():
    seller_account = approve_school_for_sale(create_school("OSK Wyłączona"))
    seller_account.status = PaymentSellerAccountStatus.DISABLED
    seller_account.save(update_fields=["status"])

    response = _admin_client().patch(
        f"{SELLER_ACCOUNTS_URL}{seller_account.uuid}/",
        {"providerAccountId": "acct_after_switch_off"},
        format="json",
    )

    assert response.status_code == 200, response.data
    assert response.data["status"] == PaymentSellerAccountStatus.DISABLED
