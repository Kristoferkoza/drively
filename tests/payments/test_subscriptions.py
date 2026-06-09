import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.payments.choices import PaymentSubscriptionStatus
from apps.payments.models import PaymentCheckoutSession, PaymentSubscription

pytestmark = pytest.mark.django_db


def authenticated_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def create_theory_subscription(client):
    response = client.post(
        "/api/v1/payments/checkout-sessions/",
        {"priceCode": "theory-monthly"},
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
