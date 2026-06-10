import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.payments.choices import (
    PaymentCheckoutConsentType,
    PaymentEntitlementStatus,
    PaymentProviderEventType,
    PaymentSubscriptionStatus,
)
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentProviderEvent,
    PaymentRefund,
    PaymentSubscription,
)
from apps.payments.services import expire_payment_subscriptions

pytestmark = pytest.mark.django_db


SUBSCRIPTION_CHECKOUT_CONSENTS = [
    PaymentCheckoutConsentType.TERMS_AND_CONDITIONS,
    PaymentCheckoutConsentType.REFUND_POLICY,
    PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
    PaymentCheckoutConsentType.SUBSCRIPTION_RENEWAL,
]


def subscription_checkout_payload(price_code: str, **overrides):
    return {
        "priceCode": price_code,
        "acceptedConsents": SUBSCRIPTION_CHECKOUT_CONSENTS,
        **overrides,
    }


def authenticated_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def create_theory_subscription(client):
    response = client.post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )
    assert response.status_code == 201
    return response


def test_subscription_checkout_creates_subscription_record(user):
    client = authenticated_client(user)

    response = create_theory_subscription(client)

    subscription = PaymentSubscription.objects.select_related(
        "product",
        "price",
        "checkout_session",
    ).get(user=user)
    assert subscription.product.code == "theory-access"
    assert subscription.price.code == "theory-monthly"
    assert str(subscription.checkout_session.uuid) == response.data["uuid"]
    assert subscription.status == PaymentSubscriptionStatus.ACTIVE
    assert subscription.current_period_end > timezone.now()
    assert subscription.cancel_at_period_end is False


def test_user_can_list_payment_history_entitlements_and_subscriptions(user):
    client = authenticated_client(user)
    create_theory_subscription(client)

    sessions_response = client.get("/api/v1/payments/checkout-sessions/")
    entitlements_response = client.get("/api/v1/payments/entitlements/")
    subscriptions_response = client.get("/api/v1/payments/subscriptions/")

    assert sessions_response.status_code == 200
    assert entitlements_response.status_code == 200
    assert subscriptions_response.status_code == 200
    assert len(sessions_response.data) == 1
    assert len(entitlements_response.data) == 1
    assert len(subscriptions_response.data) == 1
    assert sessions_response.data[0]["status"] == "SUCCEEDED"
    assert entitlements_response.data[0]["code"] == "theory.full_access"
    assert subscriptions_response.data[0]["priceCode"] == "theory-monthly"


def test_user_can_cancel_subscription_at_period_end(user):
    client = authenticated_client(user)
    create_theory_subscription(client)
    subscription = PaymentSubscription.objects.get(user=user)

    response = client.post(
        f"/api/v1/payments/subscriptions/{subscription.uuid}/cancel/",
        {"reason": "Robię przerwę w nauce."},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["status"] == "ACTIVE"
    assert response.data["cancelAtPeriodEnd"] is True
    assert response.data["cancellationReason"] == "Robię przerwę w nauce."
    subscription.refresh_from_db()
    assert subscription.cancel_at_period_end is True
    assert subscription.cancelled_at is not None


def test_subscription_cancellation_keeps_access_without_refund(user):
    client = authenticated_client(user)
    create_theory_subscription(client)
    subscription = PaymentSubscription.objects.get(user=user)

    response = client.post(
        f"/api/v1/payments/subscriptions/{subscription.uuid}/cancel/",
        {"reason": "Chcę tylko zatrzymać kolejne odnowienie."},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["status"] == PaymentSubscriptionStatus.ACTIVE
    assert response.data["cancelAtPeriodEnd"] is True
    assert response.data["cancellationEffectiveAt"] == response.data["currentPeriodEnd"]
    assert response.data["cancellationPolicy"] == "access_until_period_end_no_refund"
    assert response.data["refundCreated"] is False
    assert PaymentEntitlement.objects.filter(user=user, status="ACTIVE").exists()
    assert not PaymentRefund.objects.filter(checkout_session__user=user).exists()
    assert PaymentProviderEvent.objects.filter(
        checkout_session=subscription.checkout_session,
        event_type=PaymentProviderEventType.SUBSCRIPTION_CANCELLED,
    ).exists()


def test_subscription_cancel_endpoint_is_limited_to_owner(user, django_user_model):
    owner = django_user_model.objects.create_user(
        email="owner@example.com",
        password="testpass123",
    )
    owner_client = authenticated_client(owner)
    create_theory_subscription(owner_client)
    subscription = PaymentSubscription.objects.get(user=owner)

    response = authenticated_client(user).post(
        f"/api/v1/payments/subscriptions/{subscription.uuid}/cancel/",
        {},
        format="json",
    )

    assert response.status_code == 400
    assert PaymentCheckoutSession.objects.filter(user=owner).count() == 1
    subscription.refresh_from_db()
    assert subscription.cancel_at_period_end is False


def test_expire_payment_subscriptions_closes_period_and_entitlements(user):
    client = authenticated_client(user)
    create_theory_subscription(client)
    subscription = PaymentSubscription.objects.select_related("checkout_session").get(
        user=user
    )
    current_time = timezone.now()
    expired_at = current_time - timezone.timedelta(minutes=1)
    subscription.current_period_end = expired_at
    subscription.save(update_fields=("current_period_end", "updated_at"))
    PaymentEntitlement.objects.filter(
        checkout_session=subscription.checkout_session,
    ).update(expires_at=expired_at)

    expired_count = expire_payment_subscriptions(now=current_time, batch_size=20)

    assert expired_count == 1
    subscription.refresh_from_db()
    subscription.checkout_session.refresh_from_db()
    assert subscription.status == PaymentSubscriptionStatus.EXPIRED
    assert subscription.checkout_session.access_granted is False
    assert PaymentEntitlement.objects.filter(
        checkout_session=subscription.checkout_session,
        status=PaymentEntitlementStatus.EXPIRED,
    ).count() == 1
    assert PaymentProviderEvent.objects.filter(
        checkout_session=subscription.checkout_session,
        event_type=PaymentProviderEventType.SUBSCRIPTION_EXPIRED,
    ).exists()


def test_expire_payment_subscriptions_skips_future_period(user):
    client = authenticated_client(user)
    create_theory_subscription(client)
    subscription = PaymentSubscription.objects.get(user=user)

    expired_count = expire_payment_subscriptions(now=timezone.now(), batch_size=20)

    assert expired_count == 0
    subscription.refresh_from_db()
    assert subscription.status == PaymentSubscriptionStatus.ACTIVE
