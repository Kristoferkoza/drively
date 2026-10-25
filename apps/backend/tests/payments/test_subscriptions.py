import pytest
from django.utils import timezone

from apps.payments.choices import (
    PaymentEntitlementGrantSource,
    PaymentEntitlementStatus,
    PaymentProductType,
    PaymentProvider,
    PaymentProviderEventType,
    PaymentSubscriptionStatus,
)
from apps.payments.constants import PREMIUM_ACCESS_ENTITLEMENT, THEORY_ACCESS_ENTITLEMENT
from apps.payments.entitlements import grant_manual_entitlement
from apps.payments.exceptions import PaymentCheckoutError
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentProviderEvent,
    PaymentRefund,
    PaymentSubscription,
)
from apps.payments.subscriptions import (
    cancel_subscription_at_period_end,
    expire_payment_subscriptions,
)
from tests.helpers.api import authenticated_client
from tests.helpers.users import create_user
from tests.payments.helpers import SUBSCRIPTION_CHECKOUT_CONSENTS, create_payment_admin_user

pytestmark = pytest.mark.django_db


def subscription_checkout_payload(price_code: str, **overrides):
    return {
        "priceCode": price_code,
        "acceptedConsents": SUBSCRIPTION_CHECKOUT_CONSENTS,
        **overrides,
    }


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
    owner = create_user(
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


def test_can_cancel_holds_until_the_subscription_is_cancelled(user):
    client = authenticated_client(user)
    create_theory_subscription(client)
    subscription = PaymentSubscription.objects.get(user=user)
    cancel_url = f"/api/v1/payments/subscriptions/{subscription.uuid}/cancel/"

    listed = client.get("/api/v1/payments/subscriptions/")
    cancelled = client.post(cancel_url, {}, format="json")
    repeated = client.post(cancel_url, {}, format="json")

    assert listed.data[0]["canCancel"] is True
    assert cancelled.status_code == 200
    assert cancelled.data["canCancel"] is False
    # A second cancellation keeps answering with the subscription, as it did before the guard.
    assert repeated.status_code == 200
    assert repeated.data["cancelAtPeriodEnd"] is True


@pytest.mark.parametrize(
    "status",
    [
        PaymentSubscriptionStatus.EXPIRED,
        PaymentSubscriptionStatus.CANCELLED,
        PaymentSubscriptionStatus.PAST_DUE,
    ],
)
def test_service_refuses_to_cancel_a_subscription_that_is_not_active(user, status):
    client = authenticated_client(user)
    create_theory_subscription(client)
    subscription = PaymentSubscription.objects.get(user=user)
    subscription.status = status
    subscription.save(update_fields=("status", "updated_at"))

    with pytest.raises(PaymentCheckoutError) as refusal:
        cancel_subscription_at_period_end(user=user, subscription_uuid=subscription.uuid)
    response = client.post(
        f"/api/v1/payments/subscriptions/{subscription.uuid}/cancel/", {}, format="json"
    )
    listed = client.get("/api/v1/payments/subscriptions/")

    assert refusal.value.get_codes() == "subscription_not_active"
    assert response.status_code == 400
    assert response.data["codes"] == ["subscription_not_active"]
    assert listed.data[0]["canCancel"] is False
    subscription.refresh_from_db()
    assert subscription.cancel_at_period_end is False
    assert subscription.cancelled_at is None


def test_expire_payment_subscriptions_closes_period_and_entitlements(user):
    client = authenticated_client(user)
    create_theory_subscription(client)
    subscription = PaymentSubscription.objects.select_related("checkout_session").get(user=user)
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
    assert (
        PaymentEntitlement.objects.filter(
            checkout_session=subscription.checkout_session,
            status=PaymentEntitlementStatus.EXPIRED,
        ).count()
        == 1
    )
    assert PaymentProviderEvent.objects.filter(
        checkout_session=subscription.checkout_session,
        event_type=PaymentProviderEventType.SUBSCRIPTION_EXPIRED,
    ).exists()


def test_expiring_one_subscription_does_not_cut_off_an_entitlement_another_still_extends(user):
    """PREMIUM_ACCESS also grants THEORY_ACCESS, extended past the premium session's own period by a
    running theory subscription; the premium sweep must not expire that shared entitlement.
    """
    client = authenticated_client(user)
    create_theory_subscription(client)
    theory_subscription = PaymentSubscription.objects.select_related("checkout_session").get(
        user=user, product__product_type=PaymentProductType.THEORY_ACCESS
    )
    theory_session_entitlement = PaymentEntitlement.objects.get(
        checkout_session=theory_subscription.checkout_session,
        code=THEORY_ACCESS_ENTITLEMENT,
    )

    response = client.post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("premium-monthly"),
        format="json",
    )
    assert response.status_code == 201
    premium_subscription = PaymentSubscription.objects.select_related("checkout_session").get(
        user=user, product__product_type=PaymentProductType.PREMIUM_ACCESS
    )
    premium_session_theory_entitlement = PaymentEntitlement.objects.get(
        checkout_session=premium_subscription.checkout_session,
        code=THEORY_ACCESS_ENTITLEMENT,
    )
    premium_session_premium_entitlement = PaymentEntitlement.objects.get(
        checkout_session=premium_subscription.checkout_session,
        code=PREMIUM_ACCESS_ENTITLEMENT,
    )

    # The premium purchase extended its own copy of the theory entitlement
    # past its own subscription's period: exactly the mismatch that used to
    # let the shorter period's sweep expire it early.
    assert premium_session_theory_entitlement.expires_at > premium_subscription.current_period_end

    expired_at = premium_subscription.current_period_end + timezone.timedelta(minutes=1)

    expire_payment_subscriptions(now=expired_at, batch_size=20)

    premium_subscription.refresh_from_db()
    theory_session_entitlement.refresh_from_db()
    premium_session_theory_entitlement.refresh_from_db()
    premium_session_premium_entitlement.refresh_from_db()
    assert premium_subscription.status == PaymentSubscriptionStatus.EXPIRED
    # The theory session's own, genuinely-expired copy is correctly closed.
    assert theory_session_entitlement.status == PaymentEntitlementStatus.EXPIRED
    # Premium's own perk, whose period genuinely ended, is correctly closed.
    assert premium_session_premium_entitlement.status == PaymentEntitlementStatus.EXPIRED
    # The premium session's copy of theory access, still valid on its own
    # terms, survives its session's now-closed subscription period.
    assert premium_session_theory_entitlement.status == PaymentEntitlementStatus.ACTIVE
    assert premium_session_theory_entitlement.expires_at > expired_at


def test_expire_payment_subscriptions_skips_future_period(user):
    client = authenticated_client(user)
    create_theory_subscription(client)
    subscription = PaymentSubscription.objects.get(user=user)

    expired_count = expire_payment_subscriptions(now=timezone.now(), batch_size=20)

    assert expired_count == 0
    subscription.refresh_from_db()
    assert subscription.status == PaymentSubscriptionStatus.ACTIVE


def test_manual_entitlement_grant_is_audited_and_listed(user, django_user_model):
    support_user = create_user(
        email="support@example.com",
        password="testpass123",
    )
    expires_at = timezone.now() + timezone.timedelta(days=7)

    entitlement = grant_manual_entitlement(
        user=user,
        code=THEORY_ACCESS_ENTITLEMENT,
        label="Promocyjny dostęp do teorii",
        expires_at=expires_at,
        granted_by=support_user,
        reason="Ręczny grant testowy",
        reference="SUPPORT-GRANT-001",
    )

    assert entitlement.checkout_session is None
    assert entitlement.grant_source == PaymentEntitlementGrantSource.MANUAL
    assert entitlement.granted_by == support_user
    assert entitlement.grant_reason == "Ręczny grant testowy"
    assert entitlement.grant_reference == "SUPPORT-GRANT-001"
    assert PaymentProviderEvent.objects.filter(
        provider=PaymentProvider.MANUAL,
        event_type=PaymentProviderEventType.ENTITLEMENT_GRANTED,
        payload__entitlementUuid=str(entitlement.uuid),
    ).exists()

    response = authenticated_client(user).get("/api/v1/payments/entitlements/")

    assert response.status_code == 200
    assert response.data[0]["code"] == THEORY_ACCESS_ENTITLEMENT
    assert response.data[0]["checkoutSessionUuid"] is None
    assert response.data[0]["grantSource"] == PaymentEntitlementGrantSource.MANUAL
    # Who granted it and why is the operator's note, never shown to the person it was granted to.
    assert not {"grantReason", "grantReference", "grantedByEmail"} & set(response.data[0])

    admin = authenticated_client(create_payment_admin_user("grant-reader@example.com"))
    [listed] = admin.get("/api/v1/payments/admin/entitlements/").data["items"]
    assert listed["grantReason"] == "Ręczny grant testowy"
    assert listed["grantReference"] == "SUPPORT-GRANT-001"
    assert listed["grantedByEmail"] == "support@example.com"


def test_manual_entitlement_grant_requires_future_expiration(user):
    starts_at = timezone.now()

    with pytest.raises(PaymentCheckoutError):
        grant_manual_entitlement(
            user=user,
            code=THEORY_ACCESS_ENTITLEMENT,
            label="Niepoprawny grant",
            starts_at=starts_at,
            expires_at=starts_at,
        )


def test_expire_payment_subscriptions_also_expires_lifetime_entitlements(user):
    client = authenticated_client(user)
    create_theory_subscription(client)
    subscription = PaymentSubscription.objects.select_related("checkout_session").get(user=user)
    current_time = timezone.now()
    subscription.current_period_end = current_time - timezone.timedelta(minutes=1)
    subscription.save(update_fields=("current_period_end", "updated_at"))
    subscription.checkout_session.entitlements.update(expires_at=None)

    expired_count = expire_payment_subscriptions(now=current_time, batch_size=20)

    assert expired_count == 1
    assert (
        PaymentEntitlement.objects.filter(
            checkout_session=subscription.checkout_session,
            status=PaymentEntitlementStatus.EXPIRED,
        ).count()
        == 1
    )
