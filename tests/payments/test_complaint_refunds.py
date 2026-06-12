import pytest
from django.contrib.auth import get_user_model

from apps.payments.choices import PaymentComplaintStatus, PaymentProviderEventType
from apps.payments.models import PaymentProviderEvent
from tests.payments.complaint_helpers import authenticated_client, create_checkout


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
    staff_user = get_user_model().objects.create_user(
        email="support-refund@example.com",
        password="StrongPass123!",
        is_staff=True,
    )

    response = authenticated_client(staff_user).post(
        f"/api/v1/payments/admin/complaints/{create_response.data['uuid']}/resolve/",
        {
            "status": PaymentComplaintStatus.RESOLVED,
            "resolutionNote": "Reklamacja zaakceptowana, tworzymy zwrot demo.",
            "createRefund": True,
        },
        format="json",
    )
    detail_response = client.get(f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/")

    assert response.status_code == 200
    assert response.data["status"] == PaymentComplaintStatus.RESOLVED
    assert response.data["refund"]["amount"] == checkout["amount"]
    assert response.data["refund"]["status"] == "SUCCEEDED"
    assert response.data["refundableAmount"] == 0
    assert detail_response.status_code == 200
    assert detail_response.data["refundedAmount"] == checkout["amount"]
    assert detail_response.data["orderStatus"] == "REFUNDED"
    assert (
        detail_response.data["complaints"][0]["refund"]["uuid"]
        == response.data["refund"]["uuid"]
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
