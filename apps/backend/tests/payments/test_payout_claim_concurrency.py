"""Two payouts of one seller claiming the same sale at once: the first keeps it.

PostgreSQL only: SQLite has no row locking.
"""

import threading
from datetime import timedelta

import pytest
from django.db import connection, connections, transaction

from apps.payments.choices import PaymentPayoutStatus
from apps.payments.models import PaymentPayout
from apps.payments.settlements import link_payout_checkout_sessions
from tests.payments.test_payout_transactions import TEN_DAYS_AGO, _sale
from tests.payments.test_seller_sale_lock import _wait_for_a_blocked_lock
from tests.schools.test_course_payment_refunds import create_finance_fixture

pytestmark = [
    # serialized_rollback keeps the restore in tests/conftest.py consistent, since the flush
    # after a transactional test also empties what the data migrations wrote.
    pytest.mark.django_db(transaction=True, serialized_rollback=True),
    pytest.mark.skipif(
        connection.vendor != "postgresql",
        reason="row locks need PostgreSQL; select_for_update is a no-op on SQLite",
    ),
]


def test_a_second_payout_of_the_period_does_not_take_a_sale_the_first_claimed():
    _manager, _school, (_enrollment, _payment, sale), _kept = create_finance_fixture()
    _sale(sale)
    first, second = (
        PaymentPayout.objects.create(
            seller_account=sale.seller_account,
            status=PaymentPayoutStatus.PENDING,
            period_start=TEN_DAYS_AGO - timedelta(days=5),
            period_end=TEN_DAYS_AGO + timedelta(days=5),
        )
        for _ in range(2)
    )
    first_holds_the_sale = threading.Event()
    claims = {}

    def claim_first():
        try:
            with transaction.atomic():
                claims["first"] = link_payout_checkout_sessions(first)
                first_holds_the_sale.set()
                claims["waited"] = _wait_for_a_blocked_lock()
        finally:
            connections.close_all()

    def claim_second():
        try:
            first_holds_the_sale.wait(timeout=30)
            with transaction.atomic():
                claims["second"] = link_payout_checkout_sessions(second)
        finally:
            connections.close_all()

    threads = [threading.Thread(target=claim_first), threading.Thread(target=claim_second)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=60)

    assert claims["waited"] is True
    assert claims["first"] == [str(sale.uuid)]
    assert claims["second"] == []
    sale.refresh_from_db()
    assert sale.payout == first
