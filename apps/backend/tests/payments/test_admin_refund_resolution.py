"""QA-OPS-005 D2: the permanent manual door out of a PENDING refund.

Mirrors tests/payments/test_admin_checkout_resolution.py for the checkout-side
twin (manually_resolve_checkout_session / PaymentAdminCheckoutResolveView).
"""

import pytest

from apps.payments.choices import (
    PaymentEntitlementStatus,
    PaymentOrderStatus,
    PaymentRefundStatus,
    PaymentRefundType,
)
from apps.payments.models import PaymentCheckoutSession, PaymentEntitlement, PaymentOrder
from apps.payments.refunds import create_refund_for_session
from tests.helpers.api import authenticated_client
from tests.payments.helpers import create_payment_admin_user, subscription_checkout_payload

pytestmark = pytest.mark.django_db


def _create_pending_refund(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )
    assert response.status_code == 201
    session = PaymentCheckoutSession.objects.get(uuid=response.data["uuid"])
    refund = create_refund_for_session(
        session=session,
        refund_type=PaymentRefundType.WITHDRAWAL,
        reason="Zwrot testowy.",
    )
    return session, refund


def test_payment_admin_refund_resolution_requires_staff(user):
    _session, refund = _create_pending_refund(user)

    response = authenticated_client(user).post(
        f"/api/v1/payments/admin/refunds/{refund.uuid}/resolve/",
        {"targetStatus": PaymentRefundStatus.SUCCEEDED, "reason": "Nie powinno przejść."},
        format="json",
    )

    assert response.status_code == 403


def test_staff_can_manually_confirm_a_pending_refund(user):
    session, refund = _create_pending_refund(user)
    staff_user = create_payment_admin_user(email="refund-admin@example.com")

    response = authenticated_client(staff_user).post(
        f"/api/v1/payments/admin/refunds/{refund.uuid}/resolve/",
        {
            "targetStatus": PaymentRefundStatus.SUCCEEDED,
            "reason": "Operator potwierdził zwrot telefonicznie.",
        },
        format="json",
    )

    assert response.status_code == 200, response.data
    assert response.data["status"] == PaymentRefundStatus.SUCCEEDED
    refund.refresh_from_db()
    assert refund.metadata["confirmedBy"]["source"] == "manual_admin"
    assert refund.metadata["confirmedBy"]["actorEmail"] == "refund-admin@example.com"
    session.refresh_from_db()
    assert session.access_granted is False
    assert PaymentOrder.objects.get(checkout_session=session).status == (
        PaymentOrderStatus.REFUNDED
    )
    assert not PaymentEntitlement.objects.filter(
        checkout_session=session,
        status=PaymentEntitlementStatus.ACTIVE,
    ).exists()


def test_staff_can_manually_reject_a_pending_refund(user):
    session, refund = _create_pending_refund(user)
    staff_user = create_payment_admin_user(email="refund-admin-reject@example.com")

    response = authenticated_client(staff_user).post(
        f"/api/v1/payments/admin/refunds/{refund.uuid}/resolve/",
        {
            "targetStatus": PaymentRefundStatus.FAILED,
            "reason": "Operator odrzucił zlecenie po weryfikacji.",
        },
        format="json",
    )

    assert response.status_code == 200, response.data
    assert response.data["status"] == PaymentRefundStatus.FAILED
    session.refresh_from_db()
    assert session.access_granted is True
    assert PaymentOrder.objects.get(checkout_session=session).status == PaymentOrderStatus.PAID
    assert PaymentEntitlement.objects.filter(
        checkout_session=session,
        status=PaymentEntitlementStatus.ACTIVE,
    ).exists()


def test_manual_refund_resolution_rejects_a_non_terminal_target_status(user):
    _session, refund = _create_pending_refund(user)
    staff_user = create_payment_admin_user(email="refund-admin-target@example.com")

    response = authenticated_client(staff_user).post(
        f"/api/v1/payments/admin/refunds/{refund.uuid}/resolve/",
        {"targetStatus": PaymentRefundStatus.PENDING, "reason": "Nieprawidłowy cel."},
        format="json",
    )

    assert response.status_code == 400
    assert "targetStatus" in response.data


def test_manual_refund_resolution_rejects_a_short_reason(user):
    _session, refund = _create_pending_refund(user)
    staff_user = create_payment_admin_user(email="refund-admin-reason@example.com")

    response = authenticated_client(staff_user).post(
        f"/api/v1/payments/admin/refunds/{refund.uuid}/resolve/",
        {"targetStatus": PaymentRefundStatus.SUCCEEDED, "reason": "abc"},
        format="json",
    )

    assert response.status_code == 400
    assert "reason" in response.data


def test_manual_refund_resolution_rejects_an_already_terminal_refund(user):
    _session, refund = _create_pending_refund(user)
    staff_user = create_payment_admin_user(email="refund-admin-terminal@example.com")
    first = authenticated_client(staff_user).post(
        f"/api/v1/payments/admin/refunds/{refund.uuid}/resolve/",
        {
            "targetStatus": PaymentRefundStatus.SUCCEEDED,
            "reason": "Operator potwierdził zwrot telefonicznie.",
        },
        format="json",
    )
    assert first.status_code == 200

    second = authenticated_client(staff_user).post(
        f"/api/v1/payments/admin/refunds/{refund.uuid}/resolve/",
        {
            "targetStatus": PaymentRefundStatus.FAILED,
            "reason": "Druga próba rozstrzygnięcia tego samego zwrotu.",
        },
        format="json",
    )

    assert second.status_code == 400
    assert second.data["detail"] == "Zwrot ma już status końcowy."
    refund.refresh_from_db()
    assert refund.status == PaymentRefundStatus.SUCCEEDED
