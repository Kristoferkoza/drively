"""A seller account disabled while a purchase is under way refuses it, and sales do not queue.

PostgreSQL only: SQLite has no row locking.
"""

import threading
import time

import pytest
from django.db import connection, connections, transaction

from apps.payments.choices import PaymentSellerAccountStatus
from apps.payments.models import PaymentCheckoutSession, PaymentSellerAccount
from apps.payments.seller_accounts import get_school_seller_account_for_sale
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_selling_school
from tests.helpers.users import create_user
from tests.payments.helpers import school_service_checkout_payload
from tests.payments.test_school_service_checkout import create_standalone_driving_service

pytestmark = [
    # serialized_rollback keeps the restore in tests/conftest.py consistent, since the flush
    # after a transactional test also empties what the data migrations wrote.
    pytest.mark.django_db(transaction=True, serialized_rollback=True),
    pytest.mark.skipif(
        connection.vendor != "postgresql",
        reason="row locks need PostgreSQL; select_for_update is a no-op on SQLite",
    ),
]


# Generous: a first request on a fresh thread takes seconds here before it reaches the lock.
def _wait_for_a_blocked_lock(seconds=30.0):
    """Whether another session queues on a row lock within the time; without the lock nobody does."""
    deadline = time.monotonic() + seconds
    with connection.cursor() as cursor:
        while time.monotonic() < deadline:
            # This test database only: parallel workers wait on locks of their own. The view is
            # a snapshot frozen for the transaction until cleared.
            cursor.execute("SELECT pg_stat_clear_snapshot()")
            cursor.execute(
                "SELECT count(*) FROM pg_stat_activity"
                " WHERE wait_event_type = 'Lock' AND datname = current_database()"
            )
            if cursor.fetchone()[0]:
                return True
            time.sleep(0.05)
    return False


def test_a_disabling_committed_before_the_session_is_written_refuses_the_sale():
    school = create_selling_school("OSK Wyłączona w Trakcie")
    service = create_standalone_driving_service(school)
    buyer = create_user("kupujacy-w-trakcie@example.com")
    disabling_holds_the_row = threading.Event()
    purchase = {}

    def disable_the_account():
        try:
            with transaction.atomic():
                PaymentSellerAccount.objects.select_for_update().filter(
                    source_id=str(school.uuid)
                ).update(status=PaymentSellerAccountStatus.DISABLED)
                disabling_holds_the_row.set()
                purchase["waited"] = _wait_for_a_blocked_lock()
        finally:
            connections.close_all()

    def buy():
        try:
            disabling_holds_the_row.wait(timeout=30)
            response = authenticated_client(buyer).post(
                "/api/v1/payments/checkout-sessions/",
                school_service_checkout_payload(service.uuid),
                format="json",
            )
            purchase["status"] = response.status_code
            purchase["body"] = str(response.data)
        finally:
            connections.close_all()

    threads = [threading.Thread(target=disable_the_account), threading.Thread(target=buy)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=60)

    assert not any(thread.is_alive() for thread in threads)
    assert purchase["waited"] is True, purchase
    assert purchase["status"] == 400
    assert "nie może jeszcze przyjmować płatności" in purchase["body"]
    assert not PaymentCheckoutSession.objects.filter(
        seller_account__source_id=str(school.uuid)
    ).exists()


def test_a_sale_in_flight_does_not_hold_up_another_sale_of_the_same_school():
    school = create_selling_school("OSK Dwie Sprzedaże")
    service = create_standalone_driving_service(school)
    buyer = create_user("drugi-kupujacy@example.com")
    first_sale_holds_the_check = threading.Event()
    second_sale_done = threading.Event()
    outcome = {}

    def first_sale_in_flight():
        try:
            with transaction.atomic():
                get_school_seller_account_for_sale(school)
                first_sale_holds_the_check.set()
                outcome["second_finished_meanwhile"] = second_sale_done.wait(timeout=30)
        finally:
            connections.close_all()

    def second_sale():
        try:
            first_sale_holds_the_check.wait(timeout=30)
            response = authenticated_client(buyer).post(
                "/api/v1/payments/checkout-sessions/",
                school_service_checkout_payload(service.uuid),
                format="json",
            )
            outcome["status"] = response.status_code
            second_sale_done.set()
        finally:
            connections.close_all()

    threads = [threading.Thread(target=first_sale_in_flight), threading.Thread(target=second_sale)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=60)

    assert not any(thread.is_alive() for thread in threads)
    assert outcome["status"] == 201
    assert outcome["second_finished_meanwhile"] is True
