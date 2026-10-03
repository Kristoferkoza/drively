from datetime import date
from decimal import Decimal

import pytest

from apps.payments.choices import (
    PaymentAccessMode,
    PaymentBillingPeriod,
    PaymentPayoutStatus,
    PaymentProductType,
    PaymentProvider,
    PaymentSellerAccountType,
    PaymentSettlementModel,
)
from apps.payments.models import (
    PaymentCommissionPolicy,
    PaymentPayout,
    PaymentProviderFeePolicy,
)
from tests.helpers.api import authenticated_client
from tests.payments.helpers import create_payment_admin_user

pytestmark = pytest.mark.django_db


ADMIN_CATALOG_ENDPOINTS = [
    "/api/v1/payments/admin/products/",
    "/api/v1/payments/admin/prices/",
    "/api/v1/payments/admin/commission-policies/",
    "/api/v1/payments/admin/provider-fee-policies/",
    "/api/v1/payments/admin/seller-accounts/",
    "/api/v1/payments/admin/payouts/",
]


@pytest.mark.parametrize("endpoint", ADMIN_CATALOG_ENDPOINTS)
def test_payment_admin_catalog_endpoints_require_staff(user, endpoint):
    response = authenticated_client(user).get(endpoint)

    assert response.status_code == 403


def test_staff_can_create_product_and_price():
    client = authenticated_client(create_payment_admin_user("payment-catalog-admin@example.com"))

    product_response = client.post(
        "/api/v1/payments/admin/products/",
        {
            "code": "SCHOOL-SERVICE-BUNDLE-DEMO",
            "name": "Pakiet usług dodatkowych szkoły",
            "description": "Produkt testowy pod przyszłe pakiety usług.",
            "productType": PaymentProductType.SCHOOL_SERVICE,
            "accessMode": PaymentAccessMode.ONE_TIME,
            "metadata": {"demo": True},
        },
        format="json",
    )

    assert product_response.status_code == 201, product_response.data
    assert product_response.data["code"] == "school-service-bundle-demo"
    assert product_response.data["productType"] == PaymentProductType.SCHOOL_SERVICE
    assert product_response.data["priceCount"] == 0

    price_response = client.post(
        "/api/v1/payments/admin/prices/",
        {
            "productCode": product_response.data["code"],
            "code": "SCHOOL-SERVICE-BUNDLE-DEMO-30D",
            "label": "Pakiet na 30 dni",
            "amount": 4900,
            "billingPeriod": PaymentBillingPeriod.ONE_TIME,
            "durationDays": 30,
            "platformCommissionRate": "0.00",
            "sortOrder": 10,
        },
        format="json",
    )

    assert price_response.status_code == 201, price_response.data
    assert price_response.data["code"] == "school-service-bundle-demo-30d"
    assert price_response.data["productCode"] == product_response.data["code"]
    assert price_response.data["amount"] == 4900

    list_response = client.get(
        "/api/v1/payments/admin/prices/",
        {"productCode": product_response.data["code"]},
    )

    assert list_response.status_code == 200
    assert list_response.data["totalCount"] == 1
    assert list_response.data["items"][0]["uuid"] == price_response.data["uuid"]


def test_staff_can_manage_commission_and_provider_fee_policies():
    client = authenticated_client(create_payment_admin_user("payment-catalog-admin@example.com"))

    commission_response = client.post(
        "/api/v1/payments/admin/commission-policies/",
        {
            "code": "SCHOOL-SERVICE-BUNDLE-COMMISSION",
            "name": "Prowizja dla pakietów usług",
            "productType": PaymentProductType.SCHOOL_SERVICE,
            "rate": "5.00",
            "fixedFeeAmount": 100,
            "priority": 250,
        },
        format="json",
    )

    assert commission_response.status_code == 201, commission_response.data
    assert commission_response.data["code"] == "school-service-bundle-commission"
    assert commission_response.data["productType"] == PaymentProductType.SCHOOL_SERVICE
    assert commission_response.data["fixedFeeAmount"] == 100

    commission_uuid = commission_response.data["uuid"]
    deactivate_response = client.patch(
        f"/api/v1/payments/admin/commission-policies/{commission_uuid}/",
        {"isActive": False},
        format="json",
    )

    assert deactivate_response.status_code == 200, deactivate_response.data
    assert deactivate_response.data["isActive"] is False
    assert PaymentCommissionPolicy.objects.get(uuid=commission_uuid).is_active is False

    provider_fee_response = client.post(
        "/api/v1/payments/admin/provider-fee-policies/",
        {
            "code": "DEMO-SCHOOL-SERVICE-BUNDLE-FEE",
            "name": "Opłata PSP dla pakietów usług",
            "provider": PaymentProvider.DEMO,
            "productType": PaymentProductType.SCHOOL_SERVICE,
            "rate": "1.20",
            "fixedFeeAmount": 30,
            "priority": 300,
        },
        format="json",
    )

    assert provider_fee_response.status_code == 201, provider_fee_response.data
    assert provider_fee_response.data["provider"] == PaymentProvider.DEMO
    assert Decimal(str(provider_fee_response.data["rate"])) == Decimal("1.20")
    assert PaymentProviderFeePolicy.objects.filter(code="demo-school-service-bundle-fee").exists()


def test_staff_can_manage_seller_accounts_and_provider_payout_snapshots():
    client = authenticated_client(create_payment_admin_user("payment-catalog-admin@example.com"))

    seller_response = client.post(
        "/api/v1/payments/admin/seller-accounts/",
        {
            "accountType": PaymentSellerAccountType.SCHOOL,
            "sourceType": "school",
            "sourceId": "school-demo-1",
            "displayName": "Szkoła Demo",
            "provider": PaymentProvider.DEMO,
            "providerAccountId": "acct_demo_school_1",
            "settlementModel": PaymentSettlementModel.PROVIDER_SPLIT,
            "payoutsManagedByProvider": True,
        },
        format="json",
    )

    assert seller_response.status_code == 201, seller_response.data
    assert seller_response.data["sourceType"] == "school"
    assert seller_response.data["payoutCount"] == 0

    seller_uuid = seller_response.data["uuid"]
    payout_response = client.post(
        "/api/v1/payments/admin/payouts/",
        {
            "sellerAccountUuid": seller_uuid,
            # Pending, not paid: a paid payout keeps its status (test_admin_seller_accounts_guard).
            "status": PaymentPayoutStatus.PENDING,
            "periodStart": "2026-06-01",
            "periodEnd": "2026-06-30",
            "grossAmount": 12000,
            "platformFeeAmount": 1200,
            "providerFeeAmount": 300,
            "sellerAmount": 10500,
            "payoutAmount": 10500,
            "payoutReference": "po_demo_school_1",
            "notes": "Snapshot rozliczenia z operatora.",
        },
        format="json",
    )

    assert payout_response.status_code == 201, payout_response.data
    assert payout_response.data["sellerAccountUuid"] == seller_uuid
    assert payout_response.data["payoutAmount"] == 10500

    payout_uuid = payout_response.data["uuid"]
    update_response = client.patch(
        f"/api/v1/payments/admin/payouts/{payout_uuid}/",
        {"status": PaymentPayoutStatus.FAILED, "notes": "Operator odrzucił rozliczenie."},
        format="json",
    )

    assert update_response.status_code == 200, update_response.data
    assert update_response.data["status"] == PaymentPayoutStatus.FAILED
    assert PaymentPayout.objects.get(uuid=payout_uuid).period_start == date(2026, 6, 1)

    seller_list_response = client.get(
        "/api/v1/payments/admin/seller-accounts/",
        {"sourceType": "school", "sourceId": "school-demo"},
    )

    assert seller_list_response.status_code == 200
    assert seller_list_response.data["totalCount"] == 1
    assert seller_list_response.data["items"][0]["uuid"] == seller_uuid


def test_catalog_list_filters_by_activity_and_code_fragment():
    client = authenticated_client(create_payment_admin_user("payment-filter-admin@example.com"))
    uuids = {}
    for code in ("filter-demo-kept", "filter-demo-hidden", "other-demo"):
        response = client.post(
            "/api/v1/payments/admin/products/",
            {
                "code": code,
                "name": f"Produkt {code}",
                "description": "Produkt testowy filtrów.",
                "productType": PaymentProductType.SCHOOL_SERVICE,
                "accessMode": PaymentAccessMode.ONE_TIME,
            },
            format="json",
        )
        assert response.status_code == 201, response.data
        uuids[code] = response.data["uuid"]
    deactivate_response = client.patch(
        f"/api/v1/payments/admin/products/{uuids['filter-demo-hidden']}/",
        {"isActive": False},
        format="json",
    )
    assert deactivate_response.status_code == 200, deactivate_response.data

    def listed_codes(is_active):
        response = client.get(
            "/api/v1/payments/admin/products/", {"isActive": is_active, "code": "FILTER-DEMO"}
        )
        assert response.status_code == 200, response.data
        return sorted(item["code"] for item in response.data["items"])

    assert listed_codes("false") == ["filter-demo-hidden"]
    assert listed_codes("true") == ["filter-demo-kept"]
    assert listed_codes("any") == ["filter-demo-hidden", "filter-demo-kept"]


def test_admin_payout_list_rejects_a_malformed_seller_account_uuid():
    client = authenticated_client(create_payment_admin_user("payout-filter-admin@example.com"))

    response = client.get("/api/v1/payments/admin/payouts/", {"sellerAccountUuid": "not-a-uuid"})

    assert response.status_code == 400
    assert "sellerAccountUuid" in response.data
