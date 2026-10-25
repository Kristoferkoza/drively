import pytest

from apps.payments.choices import (
    PaymentComplaintStatus,
    PaymentProviderEventType,
    PaymentRefundStatus,
    PaymentRefundType,
)
from apps.payments.complaints import update_payment_complaint_status
from apps.payments.exceptions import PaymentCheckoutError
from apps.payments.models import PaymentComplaint, PaymentProviderEvent, PaymentRefund
from tests.helpers.api import authenticated_client
from tests.payments.complaint_helpers import create_checkout
from tests.payments.helpers import create_payment_admin_user, settle_refund

pytestmark = pytest.mark.django_db


def test_staff_can_resolve_refund_complaint_and_create_refund(user):
    client = authenticated_client(user)
    checkout = create_checkout(client)
    create_response = client.post(
        f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/",
        {
            "complaintType": "REFUND_REQUEST",
            "subject": "Prośba o zwrot płatności",
            "message": "Proszę o zwrot, bo zakup był wykonany omyłkowo podczas prezentacji.",
            "requestedAmount": checkout["amount"],
        },
        format="json",
    )
    staff_user = create_payment_admin_user(email="support-refund@example.com")

    response = authenticated_client(staff_user).post(
        f"/api/v1/payments/admin/complaints/{create_response.data['uuid']}/resolve/",
        {
            "status": PaymentComplaintStatus.RESOLVED,
            "resolutionNote": "Reklamacja zaakceptowana, tworzymy zwrot demo.",
            "createRefund": True,
            "refundType": PaymentRefundType.WITHDRAWAL,
        },
        format="json",
    )
    assert response.status_code == 200
    assert response.data["status"] == PaymentComplaintStatus.RESOLVED
    assert response.data["refund"]["amount"] == checkout["amount"]
    # An accepted complaint creates a PENDING refund, not a
    # settled one; the operator still has to confirm the money actually moved.
    assert response.data["refund"]["status"] == PaymentRefundStatus.PENDING
    assert response.data["refund"]["refundType"] == PaymentRefundType.WITHDRAWAL
    # The full amount is already committed to this PENDING refund, so nothing
    # is left to refund again while it awaits confirmation.
    assert response.data["refundableAmount"] == 0

    refund = PaymentRefund.objects.get(uuid=response.data["refund"]["uuid"])
    settle_refund(refund)

    detail_response = client.get(f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/")
    assert detail_response.status_code == 200
    assert detail_response.data["refundedAmount"] == checkout["amount"]
    assert detail_response.data["orderStatus"] == "REFUNDED"
    assert (
        detail_response.data["complaints"][0]["refund"]["uuid"] == response.data["refund"]["uuid"]
    )
    assert PaymentProviderEvent.objects.filter(
        event_type=PaymentProviderEventType.REFUND_SUCCEEDED,
        payload__refundUuid=response.data["refund"]["uuid"],
    ).exists()
    assert PaymentProviderEvent.objects.filter(
        event_type=PaymentProviderEventType.COMPLAINT_UPDATED,
        payload__complaintUuid=create_response.data["uuid"],
        payload__refundUuid=response.data["refund"]["uuid"],
    ).exists()


def test_staff_must_pick_a_refund_type(user):
    """A refund's commission outcome depends on its type, so
    support can no longer create one without naming it."""
    client = authenticated_client(user)
    checkout = create_checkout(client)
    create_response = client.post(
        f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/",
        {
            "complaintType": "REFUND_REQUEST",
            "subject": "Prośba o zwrot płatności",
            "message": "Proszę o zwrot, bo zakup był wykonany omyłkowo podczas prezentacji.",
            "requestedAmount": checkout["amount"],
        },
        format="json",
    )
    staff_user = create_payment_admin_user(email="support-no-refund-type@example.com")

    response = authenticated_client(staff_user).post(
        f"/api/v1/payments/admin/complaints/{create_response.data['uuid']}/resolve/",
        {
            "status": PaymentComplaintStatus.RESOLVED,
            "resolutionNote": "Reklamacja zaakceptowana, tworzymy zwrot demo.",
            "createRefund": True,
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["refundType"][0] == "Wybierz typ zwrotu."


def test_service_refuses_a_refund_for_a_complaint_that_is_not_a_refund_request(user):
    client = authenticated_client(user)
    checkout = create_checkout(client)
    created = client.post(
        f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/",
        {
            "complaintType": "ACCESS_PROBLEM",
            "subject": "Brak dostępu po płatności",
            "message": "Po płatności nadal nie widzę aktywnego dostępu do teorii.",
        },
        format="json",
    )
    complaint = PaymentComplaint.objects.get(uuid=created.data["uuid"])
    staff_user = create_payment_admin_user(email="support-access@example.com")

    with pytest.raises(PaymentCheckoutError) as refusal:
        update_payment_complaint_status(
            complaint=complaint,
            status=PaymentComplaintStatus.RESOLVED,
            actor=staff_user,
            resolution_note="Dostęp przywrócony ręcznie.",
            create_refund=True,
            refund_type=PaymentRefundType.WITHDRAWAL,
        )

    assert refusal.value.get_codes() == "refund_requires_refund_request"
    assert not PaymentRefund.objects.filter(checkout_session__uuid=checkout["uuid"]).exists()
    complaint.refresh_from_db()
    assert complaint.status == PaymentComplaintStatus.NEW
    assert complaint.refund_id is None
