import pytest

from apps.payments.choices import PaymentComplaintStatus, PaymentProviderEventType
from apps.payments.models import PaymentComplaint, PaymentProviderEvent
from tests.helpers.api import authenticated_client
from tests.payments.complaint_helpers import create_checkout

pytestmark = pytest.mark.django_db


def test_user_can_cancel_open_payment_complaint(user):
    client = authenticated_client(user)
    checkout = create_checkout(client)
    create_response = client.post(
        f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/",
        {
            "complaintType": "OTHER",
            "subject": "Błędne zgłoszenie",
            "message": "To zgłoszenie utworzyłem omyłkowo i chcę je anulować.",
        },
        format="json",
    )

    response = client.post(
        f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/"
        f"{create_response.data['uuid']}/cancel/",
        {},
        format="json",
    )

    assert create_response.status_code == 201
    assert response.status_code == 200
    assert response.data["status"] == PaymentComplaintStatus.CANCELLED
    assert response.data["canBeCancelledByUser"] is False
    # User-facing responses must never expose the handler's e-mail (internal PII).
    assert "handledByEmail" not in response.data
    assert response.data["handledAt"] is not None
    assert response.data["resolvedAt"] is not None
    assert response.data["resolutionNote"] == "Zgłoszenie anulowane przez użytkownika."
    assert PaymentProviderEvent.objects.filter(
        event_type=PaymentProviderEventType.COMPLAINT_UPDATED,
        payload__complaintUuid=create_response.data["uuid"],
        payload__status=PaymentComplaintStatus.CANCELLED,
    ).exists()


def test_user_cannot_cancel_closed_payment_complaint(user):
    client = authenticated_client(user)
    checkout = create_checkout(client)
    create_response = client.post(
        f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/",
        {
            "complaintType": "OTHER",
            "subject": "Sprawa zamknięta",
            "message": "To zgłoszenie zostanie najpierw zamknięte przez support.",
        },
        format="json",
    )
    complaint = PaymentComplaint.objects.get(uuid=create_response.data["uuid"])
    complaint.status = PaymentComplaintStatus.RESOLVED
    complaint.resolution_note = "Sprawa została rozwiązana poza systemem."
    complaint.save(update_fields=("status", "resolution_note", "updated_at"))

    response = client.post(
        f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/"
        f"{create_response.data['uuid']}/cancel/",
        {},
        format="json",
    )

    assert response.status_code == 400
    complaint.refresh_from_db()
    assert complaint.status == PaymentComplaintStatus.RESOLVED
