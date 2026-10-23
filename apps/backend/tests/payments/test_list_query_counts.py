import uuid

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext

from apps.payments.choices import PaymentRefundType
from apps.payments.models import PaymentCheckoutSession, PaymentComplaint
from apps.payments.refunds import create_refund_for_session
from apps.payments.seller_accounts import ensure_school_seller_account
from apps.payments.settlements import build_seller_settlement_details
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_school
from tests.helpers.users import create_user
from tests.payments.helpers import create_paid_checkout, create_payment_admin_user, settle_refund

pytestmark = pytest.mark.django_db

PARTIAL_REFUND = 5


def _add_refunded_sales(paid, count, *, seller_account):
    for _ in range(count):
        reference = f"DEMO-LIST-{uuid.uuid4().hex[:12]}"
        sale = PaymentCheckoutSession.objects.get(pk=paid.pk)
        sale.pk = None
        sale.uuid = uuid.uuid4()
        sale.provider_reference = reference
        sale.idempotency_key = reference
        sale.seller_account = seller_account
        sale.save()
        settle_refund(
            create_refund_for_session(
                session=sale,
                refund_type=PaymentRefundType.WITHDRAWAL,
                amount=PARTIAL_REFUND,
                reason="Zwrot częściowy.",
            )
        )
        PaymentComplaint.objects.create(
            user=sale.user,
            checkout_session=sale,
            subject="Reklamacja",
            message="Proszę o zwrot reszty.",
        )


def _refund_queries(context):
    return sum("payments_paymentrefund" in query["sql"] for query in context.captured_queries)


def _count_over_two_and_four_sales(read):
    """Refund queries for one read over two refunded sales, then over four."""
    paid = create_paid_checkout(create_user(email="list-refunds@example.com"))
    seller_account = ensure_school_seller_account(create_school("OSK Lista Zwrotów"))
    _add_refunded_sales(paid, 2, seller_account=seller_account)
    with CaptureQueriesContext(connection) as small:
        read(paid.user, seller_account)
    _add_refunded_sales(paid, 2, seller_account=seller_account)
    with CaptureQueriesContext(connection) as doubled:
        rows = read(paid.user, seller_account)
    return paid, rows, _refund_queries(small), _refund_queries(doubled)


def test_the_checkout_list_reads_refunded_amounts_without_a_query_per_row():
    def read(user, _seller_account):
        response = authenticated_client(user).get("/api/v1/payments/checkout-sessions/")
        assert response.status_code == 200
        return response.data

    paid, rows, small, doubled = _count_over_two_and_four_sales(read)

    refunded = [row["refundedAmount"] for row in rows if row["uuid"] != str(paid.uuid)]
    assert refunded == [PARTIAL_REFUND] * 4
    assert doubled <= small, f"{small} refund queries over 2 sales, {doubled} over 4"


def test_the_admin_complaint_list_reads_refundable_amounts_without_a_query_per_row():
    admin = authenticated_client(create_payment_admin_user())

    def read(_user, _seller_account):
        response = admin.get("/api/v1/payments/admin/complaints/")
        assert response.status_code == 200
        return response.data

    paid, rows, small, doubled = _count_over_two_and_four_sales(read)

    results = rows["results"] if isinstance(rows, dict) else rows
    assert [row["refundableAmount"] for row in results] == [paid.amount - PARTIAL_REFUND] * 4
    assert doubled <= small, f"{small} refund queries over 2 complaints, {doubled} over 4"


def test_the_seller_settlement_reads_refunded_amounts_without_a_query_per_row():
    def read(_user, seller_account):
        return build_seller_settlement_details(seller_account)["transactions"]

    _paid, rows, small, doubled = _count_over_two_and_four_sales(read)

    assert [row["refundedAmount"] for row in rows] == [PARTIAL_REFUND] * 4
    assert doubled <= small, f"{small} refund queries over 2 sales, {doubled} over 4"
