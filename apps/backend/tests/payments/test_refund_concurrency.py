import contextlib
import threading

import pytest
from django.db import connections

from apps.payments import refund_resolution
from apps.payments.catalog_sync import sync_payment_catalog
from apps.payments.choices import (
    PaymentEntitlementStatus,
    PaymentProviderEventType,
    PaymentRefundStatus,
    PaymentRefundType,
)
from apps.payments.exceptions import PaymentCheckoutError
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentOrder,
    PaymentProviderEvent,
    PaymentRefund,
)
from apps.payments.refund_resolution import apply_refund_verdict
from apps.payments.refunds import create_refund_for_session
from tests.helpers.api import authenticated_client
from tests.payments.helpers import subscription_checkout_payload

# serialized_rollback keeps the restore in tests/conftest.py consistent, since the flush
# after a transactional test also empties what the data migrations wrote.
pytestmark = pytest.mark.django_db(transaction=True, serialized_rollback=True)


def test_concurrent_refunds_never_exceed_session_amount(user):
    """Two concurrent full refunds of one session: the checkout session lock makes the second
    see the first and be refused, instead of both refunding from the same snapshot.
    """
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )
    assert response.status_code == 201
    session_uuid = response.data["uuid"]
    session_amount = response.data["amount"]

    barrier = threading.Barrier(2)
    results: list[tuple[bool, str]] = []
    results_lock = threading.Lock()

    def attempt_refund():
        try:
            barrier.wait(timeout=5)
            session = PaymentCheckoutSession.objects.get(uuid=session_uuid)
            create_refund_for_session(
                session=session,
                refund_type=PaymentRefundType.WITHDRAWAL,
                amount=session_amount,
                reason="Zwrot testowy - wspolbieznosc",
            )
            with results_lock:
                results.append((True, ""))
        except PaymentCheckoutError as exc:
            with results_lock:
                results.append((False, str(exc)))
        finally:
            connections.close_all()

    threads = [threading.Thread(target=attempt_refund) for _ in range(2)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=10)

    assert len(results) == 2
    succeeded = [ok for ok, _ in results if ok]
    failed = [msg for ok, msg in results if not ok]

    # The core invariant: total refunded for the session can never exceed what
    # was actually paid, no matter how the two concurrent requests interleaved.
    total_refunded = sum(
        PaymentRefund.objects.filter(checkout_session__uuid=session_uuid).values_list(
            "amount", flat=True
        )
    )
    assert total_refunded <= session_amount

    # Exactly one of the two concurrent full refunds must have been rejected;
    # if the lock/guard were missing, both would succeed and double-refund.
    assert len(succeeded) == 1
    assert len(failed) == 1
    assert "przekracza dostępną kwotę" in failed[0]


def test_concurrent_apply_refund_verdict_settles_exactly_once(user):
    """Two concurrent poll ticks confirm the same PENDING refund: the refund row lock makes the
    second see the terminal status and do nothing, instead of applying side effects twice.
    """
    # The previous transactional test's flush emptied the catalog a data migration seeded,
    # so it is synced again here.
    sync_payment_catalog()
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )
    assert response.status_code == 201, response.data
    session = PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])
    refund = create_refund_for_session(
        session=session,
        refund_type=PaymentRefundType.WITHDRAWAL,
        reason="Zwrot testowy - wspolbieznosc.",
    )

    barrier = threading.Barrier(2)

    def apply_verdict():
        try:
            barrier.wait(timeout=5)
            apply_refund_verdict(
                refund=PaymentRefund.objects.get(pk=refund.pk),
                verdict=PaymentRefundStatus.SUCCEEDED,
                source="poll_reconciliation",
            )
        finally:
            connections.close_all()

    threads = [threading.Thread(target=apply_verdict) for _ in range(2)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=10)

    refund.refresh_from_db()
    session.refresh_from_db()
    assert refund.status == PaymentRefundStatus.SUCCEEDED
    assert session.access_granted is False
    assert (
        PaymentProviderEvent.objects.filter(
            refund=refund,
            event_type=PaymentProviderEventType.REFUND_SUCCEEDED,
        ).count()
        == 1
    )


def test_two_partial_refunds_settling_at_once_still_take_the_access_away(user, monkeypatch):
    """Two partial refunds that together cover the payment settle at the same moment: the session
    lock makes the later one count the earlier, so the payment reads fully refunded.
    """
    # Both settlements meet right before counting the refunded total, which is the window
    # the race needs; with the session lock the second never gets there until the first
    # commits, so the wait times out and each counts what is committed.
    counting = threading.Barrier(2)
    revoke = refund_resolution.revoke_access_after_full_refund

    def revoke_after_both_settled(session):
        with contextlib.suppress(threading.BrokenBarrierError):
            counting.wait(timeout=3)
        revoke(session)

    monkeypatch.setattr(
        refund_resolution, "revoke_access_after_full_refund", revoke_after_both_settled
    )
    sync_payment_catalog()
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )
    assert response.status_code == 201, response.data
    session = PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])
    first_half = session.amount // 2
    refunds = [
        create_refund_for_session(
            session=session,
            refund_type=PaymentRefundType.WITHDRAWAL,
            amount=amount,
            reason="Zwrot częściowy - współbieżność.",
        )
        for amount in (first_half, session.amount - first_half)
    ]
    # The order row, when there is one, also serializes the two writes; without it only the
    # session lock keeps the second settlement from counting before the first commits.
    PaymentOrder.objects.filter(checkout_session=session).delete()

    barrier = threading.Barrier(2)

    def settle(refund_pk):
        try:
            barrier.wait(timeout=5)
            apply_refund_verdict(
                refund=PaymentRefund.objects.get(pk=refund_pk),
                verdict=PaymentRefundStatus.SUCCEEDED,
                source="poll_reconciliation",
            )
        finally:
            connections.close_all()

    threads = [threading.Thread(target=settle, args=(refund.pk,)) for refund in refunds]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=10)

    assert (
        PaymentRefund.objects.filter(
            checkout_session=session, status=PaymentRefundStatus.SUCCEEDED
        ).count()
        == 2
    )
    assert not PaymentEntitlement.objects.filter(
        checkout_session=session, status=PaymentEntitlementStatus.ACTIVE
    ).exists()
