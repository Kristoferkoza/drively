import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext

from apps.payments.choices import (
    PaymentPromotionDiscountType,
    PaymentPromotionRedemptionStatus,
)
from apps.payments.models import (
    PaymentProduct,
    PaymentPromotionCode,
    PaymentPromotionRedemption,
)
from tests.helpers.api import authenticated_client
from tests.helpers.users import create_user
from tests.payments.helpers import create_payment_admin_user

pytestmark = pytest.mark.django_db


ADMIN_PROMOTION_ENDPOINTS = [
    "/api/v1/payments/admin/promotion-codes/",
    "/api/v1/payments/admin/promotion-redemptions/",
]


@pytest.mark.parametrize("endpoint", ADMIN_PROMOTION_ENDPOINTS)
def test_payment_admin_promotion_endpoints_require_staff(user, endpoint):
    response = authenticated_client(user).get(endpoint)

    assert response.status_code == 403


def test_a_promotion_code_detail_requires_a_payment_admin(user):
    promotion_code = PaymentPromotionCode.objects.create(
        code="TYLKO-ADMIN",
        name="Kod dla operatora",
        discount_type=PaymentPromotionDiscountType.NONE,
    )
    client = authenticated_client(user)
    endpoint = f"/api/v1/payments/admin/promotion-codes/{promotion_code.uuid}/"

    read_response = client.get(endpoint)
    patch_response = client.patch(endpoint, {"isActive": False}, format="json")

    assert read_response.status_code == 403
    assert patch_response.status_code == 403
    promotion_code.refresh_from_db()
    assert promotion_code.is_active is True


def test_staff_can_create_list_and_deactivate_promotion_code(user):
    product = PaymentProduct.objects.get(code="theory-access")
    client = authenticated_client(create_payment_admin_user("payment-promotion-admin@example.com"))

    create_response = client.post(
        "/api/v1/payments/admin/promotion-codes/",
        {
            "code": "summer-20",
            "name": "Letni rabat na teorię",
            "description": "Kod testowy dla panelu operacyjnego.",
            "discountType": PaymentPromotionDiscountType.PERCENTAGE,
            "discountPercent": "20.00",
            "maxRedemptions": 25,
            "maxRedemptionsPerUser": 1,
            "appliesToProductCode": product.code,
        },
        format="json",
    )

    assert create_response.status_code == 201, create_response.data
    assert create_response.data["code"] == "SUMMER-20"
    assert create_response.data["appliesToProductCode"] == product.code
    assert create_response.data["appliedRedemptionCount"] == 0

    promotion_uuid = create_response.data["uuid"]
    PaymentPromotionRedemption.objects.create(
        promotion_code=PaymentPromotionCode.objects.get(uuid=promotion_uuid),
        user=user,
        status=PaymentPromotionRedemptionStatus.REDEEMED,
        original_amount=1000,
        discount_amount=200,
        final_amount=800,
    )

    list_response = client.get(
        "/api/v1/payments/admin/promotion-codes/",
        {"code": "summer", "isActive": "true"},
    )
    deactivate_response = client.patch(
        f"/api/v1/payments/admin/promotion-codes/{promotion_uuid}/",
        {"isActive": False, "code": "SHOULD-NOT-CHANGE"},
        format="json",
    )

    assert list_response.status_code == 200
    assert list_response.data["items"][0]["uuid"] == promotion_uuid
    assert list_response.data["items"][0]["successfulRedemptionCount"] == 1

    assert deactivate_response.status_code == 200, deactivate_response.data
    assert deactivate_response.data["code"] == "SUMMER-20"
    assert deactivate_response.data["isActive"] is False
    assert deactivate_response.data["successfulRedemptionCount"] == 1


def test_staff_can_filter_promotion_redemptions(user, django_user_model):
    other_user = create_user(
        email="other-promo@example.com",
        password="StrongPass123!",
    )
    promotion_code = PaymentPromotionCode.objects.create(
        code="OPS-REPORT",
        name="Raport operacyjny kodów",
        discount_type=PaymentPromotionDiscountType.FIXED_AMOUNT,
        discount_amount=100,
    )
    matching_redemption = PaymentPromotionRedemption.objects.create(
        promotion_code=promotion_code,
        user=user,
        status=PaymentPromotionRedemptionStatus.REDEEMED,
        original_amount=1000,
        discount_amount=100,
        final_amount=900,
    )
    PaymentPromotionRedemption.objects.create(
        promotion_code=promotion_code,
        user=other_user,
        status=PaymentPromotionRedemptionStatus.CANCELLED,
        original_amount=1000,
        discount_amount=100,
        final_amount=900,
    )

    response = authenticated_client(
        create_payment_admin_user("payment-promotion-admin@example.com")
    ).get(
        "/api/v1/payments/admin/promotion-redemptions/",
        {
            "promotionCode": "ops",
            "status": PaymentPromotionRedemptionStatus.REDEEMED,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(matching_redemption.uuid)
    assert response.data["items"][0]["promotionCode"] == "OPS-REPORT"
    assert response.data["items"][0]["userEmail"] == user.email


def test_a_promotion_code_is_changed_by_patch_only():
    promotion_code = PaymentPromotionCode.objects.create(
        code="TYLKO-PATCH",
        name="Kod przed zmianą",
        discount_type=PaymentPromotionDiscountType.NONE,
    )
    client = authenticated_client(create_payment_admin_user())

    response = client.put(
        f"/api/v1/payments/admin/promotion-codes/{promotion_code.uuid}/",
        {"code": "TYLKO-PATCH", "name": "Kod po zmianie"},
        format="json",
    )

    assert response.status_code == 405
    promotion_code.refresh_from_db()
    assert promotion_code.name == "Kod przed zmianą"


def _add_codes_with_each_redemption_status(user, indexes):
    for index in indexes:
        promotion_code = PaymentPromotionCode.objects.create(
            code=f"LISTA-{index}",
            name="Kod na liście",
            discount_type=PaymentPromotionDiscountType.NONE,
        )
        for redemption_status in (
            PaymentPromotionRedemptionStatus.APPLIED,
            PaymentPromotionRedemptionStatus.REDEEMED,
            PaymentPromotionRedemptionStatus.CANCELLED,
        ):
            PaymentPromotionRedemption.objects.create(
                promotion_code=promotion_code,
                user=user,
                status=redemption_status,
                original_amount=1000,
                discount_amount=0,
                final_amount=1000,
            )


def test_the_promotion_code_list_counts_redemptions_without_a_query_per_row(user):
    client = authenticated_client(create_payment_admin_user())

    def read():
        response = client.get("/api/v1/payments/admin/promotion-codes/", {"code": "lista-"})
        assert response.status_code == 200
        return response.data["items"]

    _add_codes_with_each_redemption_status(user, range(2))
    with CaptureQueriesContext(connection) as small:
        read()
    _add_codes_with_each_redemption_status(user, range(2, 4))
    with CaptureQueriesContext(connection) as doubled:
        rows = read()

    counts = [
        (
            row["appliedRedemptionCount"],
            row["successfulRedemptionCount"],
            row["cancelledRedemptionCount"],
        )
        for row in rows
    ]
    assert counts == [(1, 1, 1)] * 4
    assert len(doubled) <= len(small), f"{len(small)} queries over 2 codes, {len(doubled)} over 4"
