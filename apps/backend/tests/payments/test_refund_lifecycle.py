"""QA-OPS-005: a refund starts PENDING and only apply_refund_verdict may ever
write SUCCEEDED or FAILED onto it. create_refund_for_session must not shortcut
that, and a repeated or conflicting verdict on a terminal refund must be a
no-op rather than a silent overwrite of money that already moved.
"""

import pytest

from apps.payments.choices import (
    PaymentEntitlementStatus,
    PaymentOrderStatus,
    PaymentProviderEventType,
    PaymentRefundStatus,
    PaymentRefundType,
)
from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentOrder,
    PaymentProviderEvent,
)
from apps.payments.refunds import apply_refund_verdict, create_refund_for_session
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.api import authenticated_client
from tests.payments.helpers import subscription_checkout_payload

pytestmark = pytest.mark.django_db


def _create_paid_checkout(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )
    assert response.status_code == 201
    return PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])


def test_create_refund_for_session_starts_pending_without_settlement_effects(user):
    session = _create_paid_checkout(user)

    refund = create_refund_for_session(
        session=session,
        refund_type=PaymentRefundType.WITHDRAWAL,
        reason="Zwrot testowy.",
    )

    assert refund.status == PaymentRefundStatus.PENDING
    assert refund.processed_at is None
    session.refresh_from_db()
    assert session.access_granted is True
    assert PaymentOrder.objects.get(checkout_session=session).status == PaymentOrderStatus.PAID
    assert PaymentEntitlement.objects.filter(
        user=user,
        checkout_session=session,
        code=THEORY_ACCESS_ENTITLEMENT,
        status=PaymentEntitlementStatus.ACTIVE,
    ).exists()
    assert not PaymentProviderEvent.objects.filter(
        refund=refund,
        event_type=PaymentProviderEventType.REFUND_SUCCEEDED,
    ).exists()
    created_event = PaymentProviderEvent.objects.get(
        refund=refund,
        event_type=PaymentProviderEventType.REFUND_CREATED,
    )
    assert created_event.payload["status"] == PaymentRefundStatus.PENDING


def test_apply_refund_verdict_succeeded_settles_a_pending_refund(user):
    session = _create_paid_checkout(user)
    refund = create_refund_for_session(
        session=session,
        refund_type=PaymentRefundType.WITHDRAWAL,
        reason="Zwrot testowy.",
    )

    settled = apply_refund_verdict(
        refund=refund,
        verdict=PaymentRefundStatus.SUCCEEDED,
        source="poll_reconciliation",
    )

    assert settled.status == PaymentRefundStatus.SUCCEEDED
    assert settled.processed_at is not None
    assert settled.metadata["confirmedBy"]["source"] == "poll_reconciliation"
    session.refresh_from_db()
    assert session.access_granted is False
    assert PaymentOrder.objects.get(checkout_session=session).status == (
        PaymentOrderStatus.REFUNDED
    )
    assert not PaymentEntitlement.objects.filter(
        user=user,
        checkout_session=session,
        status=PaymentEntitlementStatus.ACTIVE,
    ).exists()
    assert PaymentProviderEvent.objects.filter(
        refund=refund,
        event_type=PaymentProviderEventType.REFUND_SUCCEEDED,
    ).exists()
    assert UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.PAYMENT_REFUND,
        title="Zwrot płatności został zrealizowany",
    ).exists()


def test_apply_refund_verdict_failed_leaves_access_and_order_untouched(user):
    session = _create_paid_checkout(user)
    refund = create_refund_for_session(
        session=session,
        refund_type=PaymentRefundType.WITHDRAWAL,
        reason="Zwrot testowy.",
    )

    settled = apply_refund_verdict(
        refund=refund,
        verdict=PaymentRefundStatus.FAILED,
        source="poll_reconciliation",
    )

    assert settled.status == PaymentRefundStatus.FAILED
    session.refresh_from_db()
    assert session.access_granted is True
    assert PaymentOrder.objects.get(checkout_session=session).status == PaymentOrderStatus.PAID
    assert PaymentEntitlement.objects.filter(
        user=user,
        checkout_session=session,
        status=PaymentEntitlementStatus.ACTIVE,
    ).exists()
    assert not PaymentProviderEvent.objects.filter(
        refund=refund,
        event_type=PaymentProviderEventType.REFUND_SUCCEEDED,
    ).exists()
    assert PaymentProviderEvent.objects.filter(
        refund=refund,
        event_type=PaymentProviderEventType.REFUND_FAILED,
    ).exists()
    assert UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.PAYMENT_REFUND,
        title="Zwrot płatności się nie powiódł",
    ).exists()


def test_apply_refund_verdict_same_verdict_replay_is_a_noop(user):
    session = _create_paid_checkout(user)
    refund = create_refund_for_session(
        session=session,
        refund_type=PaymentRefundType.WITHDRAWAL,
        reason="Zwrot testowy.",
    )
    apply_refund_verdict(
        refund=refund,
        verdict=PaymentRefundStatus.SUCCEEDED,
        source="poll_reconciliation",
    )

    apply_refund_verdict(
        refund=refund,
        verdict=PaymentRefundStatus.SUCCEEDED,
        source="poll_reconciliation",
    )

    refund.refresh_from_db()
    assert refund.status == PaymentRefundStatus.SUCCEEDED
    assert (
        PaymentProviderEvent.objects.filter(
            refund=refund,
            event_type=PaymentProviderEventType.REFUND_SUCCEEDED,
        ).count()
        == 1
    )
    assert (
        UserNotification.objects.filter(
            user=user,
            type=UserNotificationType.PAYMENT_REFUND,
            title="Zwrot płatności został zrealizowany",
        ).count()
        == 1
    )


def test_apply_refund_verdict_conflicting_verdict_does_not_overwrite_terminal_status(user):
    session = _create_paid_checkout(user)
    refund = create_refund_for_session(
        session=session,
        refund_type=PaymentRefundType.WITHDRAWAL,
        reason="Zwrot testowy.",
    )
    apply_refund_verdict(
        refund=refund,
        verdict=PaymentRefundStatus.SUCCEEDED,
        source="poll_reconciliation",
    )

    apply_refund_verdict(
        refund=refund,
        verdict=PaymentRefundStatus.FAILED,
        source="poll_reconciliation",
    )

    refund.refresh_from_db()
    assert refund.status == PaymentRefundStatus.SUCCEEDED
    assert not PaymentProviderEvent.objects.filter(
        refund=refund,
        event_type=PaymentProviderEventType.REFUND_FAILED,
    ).exists()
    session.refresh_from_db()
    assert session.access_granted is False
