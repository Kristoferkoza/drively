"""A purchase through Drively starts only while the marketplace is on.

With the demo provider a checkout succeeds on creation and grants access at once, so a route left open behind the pilot's hidden web pages hands out paid access to anyone who calls it.
"""

import pytest
from django.test import override_settings

from apps.payments.models import PaymentCheckoutSession, PaymentEntitlement
from tests.helpers.api import authenticated_client
from tests.payments.helpers import create_payment_admin_user, subscription_checkout_payload

pytestmark = pytest.mark.django_db

PURCHASE_ROUTES = (
    ("/api/v1/payments/checkout-sessions/", subscription_checkout_payload("premium-yearly")),
    (
        "/api/v1/payments/promotion-codes/preview/",
        {"code": "LATO-20", "priceCode": "premium-yearly"},
    ),
    ("/api/v1/payments/promotion-codes/redeem/", {"code": "LATO-20"}),
)


@override_settings(FEATURE_MARKETPLACE=False)
def test_purchase_routes_are_gone_while_the_marketplace_is_off(user):
    client = authenticated_client(user)

    for path, payload in PURCHASE_ROUTES:
        response = client.post(path, payload, format="json")
        assert response.status_code == 404, path
        assert response.data["codes"] == "feature_disabled", path

    assert not PaymentCheckoutSession.objects.filter(user=user).exists()
    assert not PaymentEntitlement.objects.filter(user=user).exists()


def test_what_was_bought_stays_readable_while_the_marketplace_is_off(user):
    client = authenticated_client(user)
    with override_settings(FEATURE_MARKETPLACE=True):
        created = client.post(
            "/api/v1/payments/checkout-sessions/",
            subscription_checkout_payload("premium-yearly"),
            format="json",
        )
    assert created.status_code == 201
    admin_client = authenticated_client(create_payment_admin_user())

    with override_settings(FEATURE_MARKETPLACE=False):
        responses = {
            "list": client.get("/api/v1/payments/checkout-sessions/"),
            "detail": client.get(f"/api/v1/payments/checkout-sessions/{created.data['uuid']}/"),
            "redemptions": client.get("/api/v1/payments/promotion-redemptions/"),
            "operations": admin_client.get("/api/v1/payments/admin/operations/"),
            "complaints": admin_client.get("/api/v1/payments/admin/complaints/"),
        }

    for name, response in responses.items():
        assert response.status_code == 200, name
