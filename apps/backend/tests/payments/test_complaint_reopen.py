import pytest

from apps.common.demo_seed.payment_showcase import set_demo_complaint_status
from apps.payments.choices import (
    PaymentComplaintStatus,
    PaymentProviderEventType,
    PaymentRefundType,
)
from apps.payments.complaints import update_payment_complaint_status
from apps.payments.exceptions import PaymentCheckoutError
from apps.payments.models import PaymentComplaint, PaymentProviderEvent
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.api import authenticated_client
from tests.payments.complaint_helpers import create_checkout
from tests.payments.helpers import create_payment_admin_user

pytestmark = pytest.mark.django_db

CLOSED_DETAIL = (
    "Ta reklamacja jest już zamknięta. Aby zmienić decyzję, najpierw otwórz ją ponownie."
)


def _create_complaint(client, *, complaint_type="ACCESS_PROBLEM"):
    checkout = create_checkout(client)
    response = client.post(
        f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/",
        {
            "complaintType": complaint_type,
            "subject": "Sprawa do decyzji",
            "message": "Proszę o rozpatrzenie zgłoszenia i zapisanie decyzji supportu.",
            "requestedAmount": checkout["amount"],
        },
        format="json",
    )
    assert response.status_code == 201
    return response.data["uuid"]


def _decide(staff_client, complaint_uuid, status, **extra):
    return staff_client.post(
        f"/api/v1/payments/admin/complaints/{complaint_uuid}/resolve/",
        {"status": status, "resolutionNote": "Decyzja supportu w sprawie.", **extra},
        format="json",
    )


def _reopen(client, complaint_uuid):
    return client.post(f"/api/v1/payments/admin/complaints/{complaint_uuid}/reopen/")


@pytest.mark.parametrize(
    "final_status",
    [
        PaymentComplaintStatus.RESOLVED,
        PaymentComplaintStatus.REJECTED,
        PaymentComplaintStatus.CANCELLED,
    ],
)
def test_a_closed_complaint_refuses_another_decision(user, final_status):
    staff_client = authenticated_client(create_payment_admin_user())
    complaint_uuid = _create_complaint(authenticated_client(user))
    closed = _decide(staff_client, complaint_uuid, final_status)
    assert closed.status_code == 200
    assert closed.data["canBeDecided"] is False
    assert closed.data["canBeReopened"] is True

    response = _decide(staff_client, complaint_uuid, PaymentComplaintStatus.IN_REVIEW)

    assert response.status_code == 400
    assert response.data["detail"] == CLOSED_DETAIL
    assert response.data["codes"] == "complaint_already_final"
    complaint = PaymentComplaint.objects.get(uuid=complaint_uuid)
    assert complaint.status == final_status
    assert complaint.resolved_at is not None


def test_a_complaint_the_payer_cancelled_refuses_a_decision(user):
    client = authenticated_client(user)
    complaint_uuid = _create_complaint(client)
    complaint = PaymentComplaint.objects.get(uuid=complaint_uuid)
    cancel = client.post(
        f"/api/v1/payments/checkout-sessions/{complaint.checkout_session.uuid}"
        f"/complaints/{complaint_uuid}/cancel/"
    )
    assert cancel.status_code == 200

    response = _decide(
        authenticated_client(create_payment_admin_user()),
        complaint_uuid,
        PaymentComplaintStatus.RESOLVED,
    )

    assert response.status_code == 400
    assert response.data["codes"] == "complaint_already_final"


def test_reopening_returns_a_closed_complaint_to_review(user):
    staff_client = authenticated_client(create_payment_admin_user())
    complaint_uuid = _create_complaint(authenticated_client(user))
    assert _decide(staff_client, complaint_uuid, PaymentComplaintStatus.REJECTED).status_code == 200
    events_before = PaymentProviderEvent.objects.filter(
        event_type=PaymentProviderEventType.COMPLAINT_UPDATED
    ).count()

    response = _reopen(staff_client, complaint_uuid)

    assert response.status_code == 200
    assert response.data["status"] == PaymentComplaintStatus.IN_REVIEW
    assert response.data["resolvedAt"] is None
    assert response.data["resolutionNote"] == ""
    assert response.data["canBeDecided"] is True
    assert response.data["canBeReopened"] is False
    assert (
        PaymentProviderEvent.objects.filter(
            event_type=PaymentProviderEventType.COMPLAINT_UPDATED
        ).count()
        == events_before + 1
    )
    latest = UserNotification.objects.filter(
        user=user, type=UserNotificationType.PAYMENT_COMPLAINT
    ).latest("created_at")
    assert latest.title == "Support weryfikuje zgłoszenie płatności"
    decided_again = _decide(staff_client, complaint_uuid, PaymentComplaintStatus.RESOLVED)
    assert decided_again.status_code == 200
    assert decided_again.data["status"] == PaymentComplaintStatus.RESOLVED


def test_an_open_complaint_cannot_be_reopened(user):
    staff_client = authenticated_client(create_payment_admin_user())
    complaint_uuid = _create_complaint(authenticated_client(user))

    response = _reopen(staff_client, complaint_uuid)

    assert response.status_code == 400
    assert response.data["codes"] == "complaint_cannot_reopen"
    assert PaymentComplaint.objects.get(uuid=complaint_uuid).status == PaymentComplaintStatus.NEW


def test_a_complaint_that_created_a_refund_keeps_its_decision(user):
    staff_client = authenticated_client(create_payment_admin_user())
    complaint_uuid = _create_complaint(authenticated_client(user), complaint_type="REFUND_REQUEST")
    resolved = _decide(
        staff_client,
        complaint_uuid,
        PaymentComplaintStatus.RESOLVED,
        createRefund=True,
        refundType=PaymentRefundType.WITHDRAWAL,
    )
    assert resolved.status_code == 200
    assert resolved.data["canBeDecided"] is False
    assert resolved.data["canBeReopened"] is False

    response = _reopen(staff_client, complaint_uuid)

    assert response.status_code == 400
    assert response.data["codes"] == "complaint_cannot_reopen"
    complaint = PaymentComplaint.objects.get(uuid=complaint_uuid)
    assert complaint.status == PaymentComplaintStatus.RESOLVED
    assert complaint.refund_id is not None


def test_a_decision_from_a_stale_copy_sees_the_complaint_closed(user):
    support = create_payment_admin_user()
    complaint_uuid = _create_complaint(authenticated_client(user))
    stale = PaymentComplaint.objects.get(uuid=complaint_uuid)
    closed = _decide(authenticated_client(support), complaint_uuid, PaymentComplaintStatus.REJECTED)
    assert closed.status_code == 200

    with pytest.raises(PaymentCheckoutError):
        update_payment_complaint_status(
            complaint=stale,
            status=PaymentComplaintStatus.IN_REVIEW,
            actor=support,
        )

    assert (
        PaymentComplaint.objects.get(uuid=complaint_uuid).status == PaymentComplaintStatus.REJECTED
    )


def test_support_reopens_a_complaint_the_payer_cancelled(user):
    client = authenticated_client(user)
    complaint_uuid = _create_complaint(client)
    complaint = PaymentComplaint.objects.get(uuid=complaint_uuid)
    cancel = client.post(
        f"/api/v1/payments/checkout-sessions/{complaint.checkout_session.uuid}"
        f"/complaints/{complaint_uuid}/cancel/"
    )
    assert cancel.status_code == 200

    response = _reopen(authenticated_client(create_payment_admin_user()), complaint_uuid)

    assert response.status_code == 200
    assert response.data["status"] == PaymentComplaintStatus.IN_REVIEW
    assert response.data["canBeCancelledByUser"] is True


def test_only_payment_admins_reopen_a_complaint(user):
    client = authenticated_client(user)
    complaint_uuid = _create_complaint(client)
    staff_client = authenticated_client(create_payment_admin_user())
    assert _decide(staff_client, complaint_uuid, PaymentComplaintStatus.REJECTED).status_code == 200

    response = _reopen(client, complaint_uuid)

    assert response.status_code == 403
    assert (
        PaymentComplaint.objects.get(uuid=complaint_uuid).status == PaymentComplaintStatus.REJECTED
    )


def test_the_demo_seed_moves_a_complaint_browser_qa_closed(user):
    support = create_payment_admin_user()
    complaint_uuid = _create_complaint(authenticated_client(user))
    assert (
        _decide(
            authenticated_client(support), complaint_uuid, PaymentComplaintStatus.RESOLVED
        ).status_code
        == 200
    )

    set_demo_complaint_status(
        complaint=PaymentComplaint.objects.get(uuid=complaint_uuid),
        support=support,
        status=PaymentComplaintStatus.IN_REVIEW,
        resolution_note="Demo: sprawa czeka na decyzję.",
    )

    complaint = PaymentComplaint.objects.get(uuid=complaint_uuid)
    assert complaint.status == PaymentComplaintStatus.IN_REVIEW
    assert complaint.resolution_note == "Demo: sprawa czeka na decyzję."
