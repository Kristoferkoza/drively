import threading

import pytest
from django.db import connections

from apps.payments.catalog_sync import sync_payment_catalog
from apps.payments.choices import (
    PaymentProviderEventType,
    PaymentRefundStatus,
    PaymentRefundType,
)
from apps.payments.exceptions import PaymentCheckoutError
from apps.payments.models import PaymentCheckoutSession, PaymentProviderEvent, PaymentRefund
from apps.payments.refund_resolution import apply_refund_verdict
from apps.payments.refunds import create_refund_for_session
from tests.helpers.api import authenticated_client
from tests.payments.helpers import subscription_checkout_payload

# serialized_rollback: the flush after a transactional test also empties what the
# data migrations wrote, and tests/conftest.py loads it back afterwards for
# whichever test the worker runs next. This flag keeps that restore consistent
# by stopping the flush from re-creating content types and permissions first.
pytestmark = pytest.mark.django_db(transaction=True, serialized_rollback=True)


def test_concurrent_refunds_never_exceed_session_amount(user):
    """Two concurrent refund requests each try to refund the full session amount.

    Without locking the checkout session row (select_for_update) while computing
    the refundable amount, both requests can read the same "nothing refunded yet"
    snapshot and both succeed, refunding 2x the amount actually paid. With the
    lock in place, the second request must serialize behind the first, observe
    the already-refunded amount, and be rejected because it would exceed the
    refundable amount.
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
    """Two concurrent poll ticks race to confirm the same PENDING refund.

    Without locking the refund row (select_for_update) while checking its
    status, both could observe PENDING and both apply the side effects (revoke
    access, close the order, send the notification) twice. With the lock in
    place, the second call must serialize behind the first, observe the
    already-terminal status, and no-op.
    """
    # The previous test in this module is also transaction=True and really
    # commits, so its teardown flushes every table, including the catalog rows
    # a data migration seeded (0008_sync_subscription_catalog_prices). Other
    # tests in this codebase hit the same gap and re-sync defensively
    # (test_provider_registry.py, test_przelewy24_adapter.py); this one needs
    # it too, being the second transaction=True test in the file.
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
