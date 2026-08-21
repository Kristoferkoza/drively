"""QA-FIN-004 / ADR D5 (finanse/adr-2026-07-21-model-prowizji.md): a refund's
type, not just its amount, decides whether the platform commission comes back.
Withdrawal and school-cancellation correct it proportionally to the refund;
a late cancellation keeps it, the intermediation service was already
delivered at enrollment.
"""

import pytest

from apps.payments.choices import PaymentRefundType
from apps.payments.models import PaymentCheckoutSession
from apps.payments.refunds import create_refund_for_session
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_selling_school
from tests.payments.helpers import school_service_checkout_payload
from tests.payments.test_school_service_checkout import (
    create_standalone_driving_service,
)

pytestmark = pytest.mark.django_db


def _create_paid_school_service_session(user, *, school_name):
    school = create_selling_school(school_name)
    service = create_standalone_driving_service(school)
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        school_service_checkout_payload(service.uuid, quantity=10),
        format="json",
    )
    assert response.status_code == 201
    assert response.data["platformFeeAmount"] == 29
    return PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])


def test_withdrawal_refund_corrects_commission_proportionally(user):
    session = _create_paid_school_service_session(
        user,
        school_name="OSK Odstapienie",
    )

    refund = create_refund_for_session(
        session=session,
        refund_type=PaymentRefundType.WITHDRAWAL,
        reason="Odstąpienie konsumenckie w terminie 14 dni.",
    )

    assert refund.platform_fee_amount == 29
    assert refund.seller_amount == session.amount - 29


def test_school_cancellation_refund_corrects_commission_fully(user):
    session = _create_paid_school_service_session(
        user,
        school_name="OSK Anulowanie Szkoly",
    )

    refund = create_refund_for_session(
        session=session,
        refund_type=PaymentRefundType.SCHOOL_CANCELLATION,
        reason="Szkoła anulowała ofertę.",
    )

    assert refund.platform_fee_amount == 29
    assert refund.seller_amount == session.amount - 29


def test_late_cancellation_refund_keeps_the_commission(user):
    session = _create_paid_school_service_session(
        user,
        school_name="OSK Rezygnacja Po Terminie",
    )

    refund = create_refund_for_session(
        session=session,
        refund_type=PaymentRefundType.LATE_CANCELLATION,
        amount=950,
        reason="Rezygnacja kursanta po terminie odstąpienia.",
    )

    assert refund.platform_fee_amount == 0
    assert refund.seller_amount == 950

    detail_response = authenticated_client(user).get(
        f"/api/v1/payments/checkout-sessions/{session.uuid}/",
    )
    refund_data = detail_response.data["refunds"][0]
    assert refund_data["refundType"] == PaymentRefundType.LATE_CANCELLATION
    assert refund_data["platformFeeAmount"] == 0
