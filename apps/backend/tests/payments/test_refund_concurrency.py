import threading

import pytest
from django.db import connections

from apps.payments.choices import PaymentRefundType
from apps.payments.exceptions import PaymentCheckoutError
from apps.payments.models import PaymentCheckoutSession, PaymentRefund
from apps.payments.refunds import create_refund_for_session
from tests.helpers.api import authenticated_client
from tests.payments.helpers import subscription_checkout_payload

pytestmark = pytest.mark.django_db(transaction=True)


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
