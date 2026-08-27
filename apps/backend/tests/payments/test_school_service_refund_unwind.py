"""A refunded school service stops being spendable.

Refunding revoked the entitlement and nothing else: the order still read PAID
in the school panel and the driving-hour package still had its hours ACTIVE.
Lesson scheduling never consults entitlements, so a student refunded for a
ten-hour package could book and drive all ten of them.
"""

from decimal import Decimal

import pytest

from apps.payments.choices import PaymentRefundType
from apps.payments.models import PaymentCheckoutSession
from apps.payments.refunds import create_refund_for_session
from apps.schools.models import (
    DrivingHourBalance,
    DrivingHourBalanceStatus,
    SchoolServiceOrder,
    SchoolServiceOrderStatus,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_selling_school
from tests.payments.helpers import school_service_checkout_payload, settle_refund
from tests.payments.test_school_service_checkout import create_standalone_driving_service

pytestmark = pytest.mark.django_db


def _buy_ten_hours(user):
    school = create_selling_school("OSK Zwrot Pakietu")
    service = create_standalone_driving_service(school)
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        school_service_checkout_payload(service.uuid, quantity=10),
        format="json",
    )
    assert response.status_code == 201
    session = PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])
    order = SchoolServiceOrder.objects.get(checkout_session=session)
    return session, order


def test_a_full_refund_cancels_the_order_and_its_hours(user):
    session, order = _buy_ten_hours(user)
    assert DrivingHourBalance.objects.get(service_order=order).purchased_units == 10

    settle_refund(
        create_refund_for_session(
            session=session,
            refund_type=PaymentRefundType.WITHDRAWAL,
            reason="Rezygnacja kursanta.",
        )
    )

    order.refresh_from_db()
    balance = DrivingHourBalance.objects.get(service_order=order)
    assert order.status == SchoolServiceOrderStatus.REFUNDED
    assert balance.status == DrivingHourBalanceStatus.CANCELLED
    assert balance.purchased_units == Decimal("0.00")


def test_hours_already_driven_are_not_taken_back(user):
    session, order = _buy_ten_hours(user)
    balance = DrivingHourBalance.objects.get(service_order=order)
    balance.used_units = Decimal("3.00")
    balance.save(update_fields=["used_units"])

    settle_refund(
        create_refund_for_session(
            session=session,
            refund_type=PaymentRefundType.WITHDRAWAL,
            reason="Zwrot po trzech jazdach.",
        )
    )

    balance.refresh_from_db()
    # The record keeps saying what happened: three hours were driven, so the
    # package cannot shrink below them (and the check constraint holds).
    assert balance.purchased_units == Decimal("3.00")
    assert balance.used_units == Decimal("3.00")


def test_a_partial_refund_leaves_the_package_alone(user):
    session, order = _buy_ten_hours(user)

    settle_refund(
        create_refund_for_session(
            session=session,
            refund_type=PaymentRefundType.WITHDRAWAL,
            amount=500,
            reason="Częściowy zwrot.",
        )
    )

    order.refresh_from_db()
    balance = DrivingHourBalance.objects.get(service_order=order)
    assert order.status == SchoolServiceOrderStatus.PAID
    assert balance.status == DrivingHourBalanceStatus.ACTIVE
    assert balance.purchased_units == 10
