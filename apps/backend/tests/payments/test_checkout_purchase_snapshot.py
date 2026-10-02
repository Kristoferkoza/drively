"""Access is granted for what was bought, not for what the catalogue says at confirmation."""

import importlib
from datetime import timedelta
from types import SimpleNamespace

import pytest
from django.apps import apps
from django.db import IntegrityError, transaction
from django.test import override_settings
from django.utils import timezone

from apps.payments.choices import PaymentAccessMode, PaymentProductType, PaymentProviderEventType
from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentPrice,
    PaymentProduct,
    PaymentSubscription,
)
from tests.helpers.api import authenticated_client
from tests.payments.helpers import post_demo_webhook, subscription_checkout_payload

pytestmark = pytest.mark.django_db

MIGRATION = importlib.import_module(
    "apps.payments.migrations.0036_checkout_session_purchase_snapshot"
)
ACCESS_MODE_MIGRATION = importlib.import_module(
    "apps.payments.migrations.0037_checkout_session_access_mode"
)
EDITOR = SimpleNamespace(connection=SimpleNamespace(alias="default"))
PRICE_CODE = "theory-monthly"


def create_pending_theory_checkout(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload(PRICE_CODE, paymentScenario="pending"),
        format="json",
    )
    assert response.status_code == 201
    return PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])


@override_settings(PAYMENTS_DEMO_WEBHOOK_SECRET="test-webhook-secret")
def test_editing_the_product_and_price_mid_payment_does_not_change_the_access_granted(user):
    session = create_pending_theory_checkout(user)
    price = PaymentPrice.objects.get(code=PRICE_CODE)
    bought_days = price.duration_days
    assert bought_days
    assert session.product_type == PaymentProductType.THEORY_ACCESS
    assert session.access_duration_days == bought_days

    PaymentProduct.objects.filter(pk=price.product_id).update(
        product_type=PaymentProductType.PREMIUM_ACCESS
    )
    PaymentPrice.objects.filter(pk=price.pk).update(duration_days=3650)

    response = post_demo_webhook(
        {
            "eventId": "demo-webhook-snapshot-paid",
            "eventType": PaymentProviderEventType.CHECKOUT_SUCCEEDED,
            "providerReference": session.provider_reference,
            "payload": {"scenario": "async-confirmation"},
        }
    )

    assert response.status_code == 200
    granted = PaymentEntitlement.objects.filter(user=user)
    assert list(granted.values_list("code", flat=True)) == [THEORY_ACCESS_ENTITLEMENT]
    expires_at = granted.get().expires_at
    assert expires_at <= timezone.now() + timedelta(days=bought_days)
    assert expires_at > timezone.now() + timedelta(days=bought_days - 1)
    detail = authenticated_client(user).get(f"/api/v1/payments/checkout-sessions/{session.uuid}/")
    assert detail.data["productType"] == PaymentProductType.THEORY_ACCESS


def test_the_migration_copies_the_product_type_and_duration_onto_older_sessions(user):
    session = create_pending_theory_checkout(user)
    PaymentCheckoutSession.objects.filter(pk=session.pk).update(
        product_type=PaymentProductType.PREMIUM_ACCESS, access_duration_days=None
    )

    MIGRATION.copy_what_was_bought(apps, EDITOR)

    session.refresh_from_db()
    assert session.product_type == PaymentProductType.THEORY_ACCESS
    assert session.access_duration_days == PaymentPrice.objects.get(code=PRICE_CODE).duration_days


def test_a_session_without_its_product_type_is_refused(user):
    session = create_pending_theory_checkout(user)

    with pytest.raises(IntegrityError), transaction.atomic():
        PaymentCheckoutSession.objects.filter(pk=session.pk).update(product_type="")


@override_settings(PAYMENTS_DEMO_WEBHOOK_SECRET="test-webhook-secret")
@pytest.mark.parametrize(
    ("mode_at_purchase", "mode_at_confirmation"),
    [
        (PaymentAccessMode.SUBSCRIPTION, PaymentAccessMode.ONE_TIME),
        (PaymentAccessMode.ONE_TIME, PaymentAccessMode.SUBSCRIPTION),
    ],
)
def test_the_access_mode_at_purchase_decides_whether_a_subscription_starts(
    user, mode_at_purchase, mode_at_confirmation
):
    product_id = PaymentPrice.objects.get(code=PRICE_CODE).product_id
    PaymentProduct.objects.filter(pk=product_id).update(access_mode=mode_at_purchase)
    session = create_pending_theory_checkout(user)
    assert session.access_mode == mode_at_purchase

    PaymentProduct.objects.filter(pk=product_id).update(access_mode=mode_at_confirmation)
    response = post_demo_webhook(
        {
            "eventId": f"demo-webhook-access-mode-{mode_at_purchase}",
            "eventType": PaymentProviderEventType.CHECKOUT_SUCCEEDED,
            "providerReference": session.provider_reference,
            "payload": {"scenario": "async-confirmation"},
        }
    )

    assert response.status_code == 200
    assert PaymentEntitlement.objects.filter(user=user).exists()
    started = PaymentSubscription.objects.filter(checkout_session=session).exists()
    assert started == (mode_at_purchase == PaymentAccessMode.SUBSCRIPTION)


def test_the_migration_copies_the_access_mode_onto_older_sessions(user):
    session = create_pending_theory_checkout(user)
    PaymentCheckoutSession.objects.filter(pk=session.pk).update(
        access_mode=PaymentAccessMode.ONE_TIME
    )

    ACCESS_MODE_MIGRATION.copy_the_access_mode(apps, EDITOR)

    session.refresh_from_db()
    assert session.access_mode == PaymentAccessMode.SUBSCRIPTION


def test_a_session_without_its_access_mode_is_refused(user):
    session = create_pending_theory_checkout(user)

    with pytest.raises(IntegrityError), transaction.atomic():
        PaymentCheckoutSession.objects.filter(pk=session.pk).update(access_mode="")
