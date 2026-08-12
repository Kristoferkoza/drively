from datetime import date
from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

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
from tests.payments.helpers import grant_payment_admin

pytestmark = pytest.mark.django_db


ADMIN_CATALOG_ENDPOINTS = [
    "/api/v1/payments/admin/products/",
    "/api/v1/payments/admin/prices/",
    "/api/v1/payments/admin/commission-policies/",
    "/api/v1/payments/admin/provider-fee-policies/",
    "/api/v1/payments/admin/seller-accounts/",
    "/api/v1/payments/admin/payouts/",
]


def authenticated_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def create_staff_user():
    return grant_payment_admin(
        get_user_model().objects.create_user(
            email="payment-catalog-admin@example.com",
            password="StrongPass123!",
            is_staff=True,
        )
    )


@pytest.mark.parametrize("endpoint", ADMIN_CATALOG_ENDPOINTS)
def test_payment_admin_catalog_endpoints_require_staff(user, endpoint):
    response = authenticated_client(user).get(endpoint)

    assert response.status_code == 403


def test_staff_can_create_product_and_price():
    client = authenticated_client(create_staff_user())

    product_response = client.post(
        "/api/v1/payments/admin/products/",
        {
            "code": "DRIVER-ZONE-BUNDLE-DEMO",
            "name": "Pakiet materiałów Strefy kierowcy",
            "description": "Produkt testowy pod przyszłe pakiety materiałów.",
            "productType": PaymentProductType.DRIVER_ZONE_MATERIAL,
            "accessMode": PaymentAccessMode.ONE_TIME,
            "metadata": {"demo": True},
        },
        format="json",
    )

    assert product_response.status_code == 201, product_response.data
    assert product_response.data["code"] == "driver-zone-bundle-demo"
    assert product_response.data["productType"] == PaymentProductType.DRIVER_ZONE_MATERIAL
    assert product_response.data["priceCount"] == 0

    price_response = client.post(
        "/api/v1/payments/admin/prices/",
        {
            "productCode": product_response.data["code"],
            "code": "DRIVER-ZONE-BUNDLE-DEMO-30D",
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
    assert price_response.data["code"] == "driver-zone-bundle-demo-30d"
    assert price_response.data["productCode"] == product_response.data["code"]
    assert price_response.data["amount"] == 4900

    list_response = client.get(
        "/api/v1/payments/admin/prices/",
        {"productCode": product_response.data["code"]},
    )

    assert list_response.status_code == 200
    assert len(list_response.data) == 1
    assert list_response.data[0]["uuid"] == price_response.data["uuid"]


def test_staff_can_manage_commission_and_provider_fee_policies():
    client = authenticated_client(create_staff_user())

    commission_response = client.post(
        "/api/v1/payments/admin/commission-policies/",
        {
            "code": "DRIVER-ZONE-BUNDLE-COMMISSION",
            "name": "Prowizja dla pakietów materiałów",
            "productType": PaymentProductType.DRIVER_ZONE_MATERIAL,
            "rate": "5.00",
            "fixedFeeAmount": 100,
            "priority": 250,
        },
        format="json",
    )

    assert commission_response.status_code == 201, commission_response.data
    assert commission_response.data["code"] == "driver-zone-bundle-commission"
    assert commission_response.data["productType"] == PaymentProductType.DRIVER_ZONE_MATERIAL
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
            "code": "DEMO-DRIVER-ZONE-BUNDLE-FEE",
            "name": "Opłata PSP dla pakietów materiałów",
            "provider": PaymentProvider.DEMO,
            "productType": PaymentProductType.DRIVER_ZONE_MATERIAL,
            "rate": "1.20",
            "fixedFeeAmount": 30,
            "priority": 300,
        },
        format="json",
    )

    assert provider_fee_response.status_code == 201, provider_fee_response.data
    assert provider_fee_response.data["provider"] == PaymentProvider.DEMO
    assert Decimal(str(provider_fee_response.data["rate"])) == Decimal("1.20")
    assert PaymentProviderFeePolicy.objects.filter(code="demo-driver-zone-bundle-fee").exists()


def test_staff_can_manage_seller_accounts_and_provider_payout_snapshots():
    client = authenticated_client(create_staff_user())

    seller_response = client.post(
        "/api/v1/payments/admin/seller-accounts/",
        {
            "accountType": PaymentSellerAccountType.AUTHOR,
            "sourceType": "driver_zone_author",
            "sourceId": "author-demo-1",
            "displayName": "Autor Demo",
            "provider": PaymentProvider.DEMO,
            "providerAccountId": "acct_demo_author_1",
            "settlementModel": PaymentSettlementModel.PROVIDER_SPLIT,
            "payoutsManagedByProvider": True,
        },
        format="json",
    )

    assert seller_response.status_code == 201, seller_response.data
    assert seller_response.data["sourceType"] == "driver_zone_author"
    assert seller_response.data["payoutCount"] == 0

    seller_uuid = seller_response.data["uuid"]
    payout_response = client.post(
        "/api/v1/payments/admin/payouts/",
        {
            "sellerAccountUuid": seller_uuid,
            "status": PaymentPayoutStatus.PAID,
            "periodStart": "2026-06-01",
            "periodEnd": "2026-06-30",
            "grossAmount": 12000,
            "platformFeeAmount": 1200,
            "providerFeeAmount": 300,
            "sellerAmount": 10500,
            "payoutAmount": 10500,
            "payoutReference": "po_demo_author_1",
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
        {"sourceType": "driver_zone_author", "sourceId": "author-demo"},
    )

    assert seller_list_response.status_code == 200
    assert len(seller_list_response.data) == 1
    assert seller_list_response.data[0]["uuid"] == seller_uuid
