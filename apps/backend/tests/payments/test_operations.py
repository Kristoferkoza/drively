from datetime import timedelta

import pytest
from django.utils import timezone

from apps.payments.choices import (
    PaymentComplaintStatus,
    PaymentProvider,
    PaymentProviderEventStatus,
    PaymentProviderEventType,
    PaymentRefundStatus,
    PaymentRefundType,
    PaymentSubscriptionStatus,
)
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentComplaint,
    PaymentProviderEvent,
    PaymentRefund,
    PaymentSubscription,
)
from apps.payments.refund_resolution import apply_refund_verdict
from apps.payments.refunds import create_refund_for_session
from tests.helpers.api import authenticated_client
from tests.payments.helpers import (
    SUBSCRIPTION_CHECKOUT_CONSENTS,
    create_payment_admin_user,
)

pytestmark = pytest.mark.django_db


def create_checkout(client, **overrides):
    payload = {
        "priceCode": "theory-monthly",
        "acceptedConsents": SUBSCRIPTION_CHECKOUT_CONSENTS,
        **overrides,
    }
    response = client.post(
        "/api/v1/payments/checkout-sessions/",
        payload,
        format="json",
    )
    assert response.status_code == 201
    return PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])


def test_payment_operations_summary_requires_staff(user):
    response = authenticated_client(user).get("/api/v1/payments/admin/operations/")

    assert response.status_code == 403


def test_staff_can_read_payment_operations_summary(user):
    staff_user = create_payment_admin_user(email="payment-ops@example.com")
    client = authenticated_client(user)
    now = timezone.now()

    stale_checkout = create_checkout(client, paymentScenario="pending")
    PaymentCheckoutSession.objects.filter(pk=stale_checkout.pk).update(
        created_at=now - timedelta(minutes=45),
        expires_at=now + timedelta(minutes=15),
    )

    overdue_checkout = create_checkout(client, paymentScenario="pending")
    PaymentCheckoutSession.objects.filter(pk=overdue_checkout.pk).update(
        expires_at=now - timedelta(minutes=1),
    )

    failed_checkout = create_checkout(client, paymentScenario="failure")
    succeeded_checkout = create_checkout(client)

    PaymentComplaint.objects.create(
        user=user,
        checkout_session=succeeded_checkout,
        complaint_type="ACCESS_PROBLEM",
        status=PaymentComplaintStatus.NEW,
        subject="Brak dostępu",
        message="Po płatności nadal nie widzę dostępu do teorii.",
        currency=succeeded_checkout.currency,
    )
    PaymentProviderEvent.objects.create(
        provider=PaymentProvider.DEMO,
        event_type=PaymentProviderEventType.CHECKOUT_FAILED,
        event_id="skipped-provider-event",
        status=PaymentProviderEventStatus.SKIPPED,
        checkout_session=failed_checkout,
        error="Checkout ma już inny terminalny status.",
    )
    pending_event = PaymentProviderEvent.objects.create(
        provider=PaymentProvider.DEMO,
        event_type=PaymentProviderEventType.CHECKOUT_SUCCEEDED,
        event_id="pending-provider-event",
        status=PaymentProviderEventStatus.PENDING,
        checkout_session=stale_checkout,
    )
    PaymentProviderEvent.objects.filter(pk=pending_event.pk).update(
        created_at=now - timedelta(minutes=45),
    )
    PaymentRefund.objects.create(
        checkout_session=succeeded_checkout,
        provider=PaymentProvider.DEMO,
        provider_reference="refund-pending-ops",
        status=PaymentRefundStatus.PENDING,
        amount=500,
        currency=succeeded_checkout.currency,
        reason="Zwrot wymaga ręcznej weryfikacji.",
    )
    PaymentSubscription.objects.filter(
        checkout_session=succeeded_checkout,
    ).update(status=PaymentSubscriptionStatus.PAST_DUE)

    response = authenticated_client(staff_user).get("/api/v1/payments/admin/operations/")

    assert response.status_code == 200
    assert response.data["staleCheckoutMinutes"] == 30
    assert response.data["totals"]["pendingCheckoutCount"] == 2
    assert response.data["totals"]["overdueCheckoutCount"] == 1
    assert response.data["totals"]["staleCheckoutCount"] == 1
    assert response.data["totals"]["skippedProviderEventCount"] == 1
    assert response.data["totals"]["pendingProviderEventCount"] == 1
    assert response.data["totals"]["openComplaintCount"] == 1
    assert response.data["totals"]["refundAttentionCount"] == 1
    assert response.data["totals"]["pastDueSubscriptionCount"] == 1
    assert response.data["totals"]["recentFailedCheckoutCount"] == 1

    sections = {section["code"]: section for section in response.data["sections"]}
    assert sections["OVERDUE_CHECKOUTS"]["severity"] == "critical"
    assert sections["STALE_CHECKOUTS"]["severity"] == "warning"
    assert sections["PROVIDER_EVENTS"]["count"] == 2
    assert sections["OPEN_COMPLAINTS"]["actionUrl"] == "/platnosci/reklamacje?status=NEW"


def test_refund_attention_count_reflects_real_pending_and_failed_refunds(user):
    """QA-OPS-005: refund_attention_count used to be structurally zero outside
    demo data, because create_refund_for_session always landed on SUCCEEDED.
    A real PENDING refund and a real FAILED verdict must now be counted."""
    staff_user = create_payment_admin_user(email="payment-ops-refunds@example.com")
    client = authenticated_client(user)

    pending_checkout = create_checkout(client)
    pending_refund = create_refund_for_session(
        session=pending_checkout,
        refund_type=PaymentRefundType.WITHDRAWAL,
        reason="Zwrot oczekujący na potwierdzenie operatora.",
    )
    assert pending_refund.status == PaymentRefundStatus.PENDING

    failed_checkout = create_checkout(client)
    failed_refund = create_refund_for_session(
        session=failed_checkout,
        refund_type=PaymentRefundType.WITHDRAWAL,
        reason="Zwrot odrzucony przez operatora.",
    )
    apply_refund_verdict(
        refund=failed_refund,
        verdict=PaymentRefundStatus.FAILED,
        source="poll_reconciliation",
    )

    response = authenticated_client(staff_user).get("/api/v1/payments/admin/operations/")

    assert response.status_code == 200
    assert response.data["totals"]["refundAttentionCount"] >= 2
    sections = {section["code"]: section for section in response.data["sections"]}
    assert sections["REFUNDS"]["severity"] == "critical"
