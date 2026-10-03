"""The permanent manual door out of a PENDING refund.

Mirrors tests/payments/test_admin_checkout_resolution.py for the checkout-side
twin (manually_resolve_checkout_session / PaymentAdminCheckoutResolveView).
"""

import pytest

from apps.payments.choices import (
    PaymentEntitlementStatus,
    PaymentOrderStatus,
    PaymentProviderEventStatus,
    PaymentRefundStatus,
    PaymentRefundType,
)
from apps.payments.exceptions import PaymentCheckoutError
from apps.payments.models import (
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentOrder,
    PaymentProviderEvent,
)
from apps.payments.operations import get_payment_operations_summary
from apps.payments.providers.demo import DemoProviderAdapter
from apps.payments.refund_resolution import apply_refund_verdict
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


def _operator_answers(monkeypatch, status):
    monkeypatch.setattr(
        DemoProviderAdapter,
        "check_refund_status",
        lambda self, intent: {"status": status, "raw": {}},
    )


def _operator_cannot_be_asked(monkeypatch):
    def unavailable(self, intent):
        raise PaymentCheckoutError(
            "Operator płatności nie obsługuje jeszcze zapytania o status zwrotu."
        )

    monkeypatch.setattr(DemoProviderAdapter, "check_refund_status", unavailable)


def _reject(refund, email):
    return authenticated_client(create_payment_admin_user(email=email)).post(
        f"/api/v1/payments/admin/refunds/{refund.uuid}/resolve/",
        {
            "targetStatus": PaymentRefundStatus.FAILED,
            "reason": "Operator odrzucił zlecenie po weryfikacji.",
        },
        format="json",
    )


def test_staff_can_manually_reject_a_pending_refund(user, monkeypatch):
    _operator_answers(monkeypatch, PaymentRefundStatus.FAILED)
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
    refund.refresh_from_db()
    assert refund.metadata["confirmedBy"]["operatorCheck"] == PaymentRefundStatus.FAILED


@pytest.mark.parametrize(
    "operator_status", [PaymentRefundStatus.SUCCEEDED, PaymentRefundStatus.PENDING]
)
def test_manual_failure_is_refused_while_the_operator_reports_the_refund_alive(
    user, monkeypatch, operator_status
):
    _operator_answers(monkeypatch, operator_status)
    _session, refund = _create_pending_refund(user)

    response = _reject(refund, f"refund-alive-{operator_status.lower()}@example.com")

    assert response.status_code == 400
    assert response.data["codes"] == "refund_not_failed_at_operator"
    refund.refresh_from_db()
    assert refund.status == PaymentRefundStatus.PENDING


def test_manual_failure_goes_through_when_the_operator_cannot_be_asked(user, monkeypatch):
    _operator_cannot_be_asked(monkeypatch)
    _session, refund = _create_pending_refund(user)

    response = _reject(refund, "refund-unasked@example.com")

    assert response.status_code == 200, response.data
    refund.refresh_from_db()
    assert refund.status == PaymentRefundStatus.FAILED
    assert refund.metadata["confirmedBy"]["operatorCheck"] == "unavailable"


def test_a_late_success_after_a_manual_failure_lands_on_the_operations_list(user, monkeypatch):
    _operator_cannot_be_asked(monkeypatch)
    _session, refund = _create_pending_refund(user)
    assert _reject(refund, "refund-late-success@example.com").status_code == 200

    apply_refund_verdict(refund=refund, verdict=PaymentRefundStatus.SUCCEEDED, source="webhook")
    apply_refund_verdict(refund=refund, verdict=PaymentRefundStatus.SUCCEEDED, source="webhook")

    refund.refresh_from_db()
    assert refund.status == PaymentRefundStatus.FAILED
    conflicts = PaymentProviderEvent.objects.filter(
        refund=refund, status=PaymentProviderEventStatus.SKIPPED
    )
    assert conflicts.count() == 1
    assert conflicts.get().payload["currentStatus"] == PaymentRefundStatus.FAILED
    sections = {
        section["code"]: section for section in get_payment_operations_summary()["sections"]
    }
    assert sections["PROVIDER_EVENTS"]["count"] == 1
    assert sections["PROVIDER_EVENTS"]["severity"] == "critical"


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
    assert second.data["codes"] == "refund_already_final"
    refund.refresh_from_db()
    assert refund.status == PaymentRefundStatus.SUCCEEDED


@pytest.mark.parametrize(
    "answer", [{"status": "ON_HOLD", "raw": {}}, {"raw": {}}], ids=["unknown", "missing"]
)
def test_manual_failure_is_refused_when_the_operator_answer_is_not_a_failure(
    user, monkeypatch, answer
):
    monkeypatch.setattr(DemoProviderAdapter, "check_refund_status", lambda self, intent: answer)
    _session, refund = _create_pending_refund(user)

    response = _reject(refund, "refund-unclear-answer@example.com")

    assert response.status_code == 400
    assert response.data["codes"] == "refund_not_failed_at_operator"
    refund.refresh_from_db()
    assert refund.status == PaymentRefundStatus.PENDING
