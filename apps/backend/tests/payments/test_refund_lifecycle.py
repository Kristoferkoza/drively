"""A refund starts PENDING and only apply_refund_verdict writes SUCCEEDED or FAILED; a repeated
or conflicting verdict on a terminal refund is a no-op, never an overwrite.
"""

import pytest

from apps.payments.choices import (
    PaymentEntitlementStatus,
    PaymentOrderStatus,
    PaymentProviderEventStatus,
    PaymentProviderEventType,
    PaymentRefundStatus,
    PaymentRefundType,
)
from apps.payments.constants import THEORY_ACCESS_ENTITLEMENT
from apps.payments.models import (
    PaymentEntitlement,
    PaymentOrder,
    PaymentProviderEvent,
)
from apps.payments.refund_resolution import apply_refund_verdict
from apps.payments.refunds import create_refund_for_session
from apps.users.models import UserNotification, UserNotificationType
from tests.payments.helpers import create_paid_checkout

pytestmark = pytest.mark.django_db


def test_create_refund_for_session_starts_pending_without_settlement_effects(user):
    session = create_paid_checkout(user)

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
    session = create_paid_checkout(user)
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
    session = create_paid_checkout(user)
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
    session = create_paid_checkout(user)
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
    session = create_paid_checkout(user)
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
    # Never applied: the verdict is kept only as a skipped event for the operations list.
    assert list(
        PaymentProviderEvent.objects.filter(
            refund=refund,
            event_type=PaymentProviderEventType.REFUND_FAILED,
        ).values_list("status", flat=True)
    ) == [PaymentProviderEventStatus.SKIPPED]
    session.refresh_from_db()
    assert session.access_granted is False
