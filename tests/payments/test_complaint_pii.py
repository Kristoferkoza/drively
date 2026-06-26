import pytest
from django.contrib.auth import get_user_model

from apps.payments.choices import PaymentComplaintStatus
from tests.payments.complaint_helpers import authenticated_client, create_checkout

pytestmark = pytest.mark.django_db


def _create_complaint(client, checkout):
    response = client.post(
        f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/",
        {
            "complaintType": "ACCESS_PROBLEM",
            "subject": "Brak dostępu po płatności",
            "message": "Po płatności nadal nie widzę odblokowanej teorii w panelu.",
        },
        format="json",
    )
    assert response.status_code == 201
    return response


def test_user_facing_complaint_endpoints_never_expose_handler_email(user):
    """The support agent's e-mail is internal PII and must not reach the owner."""
    client = authenticated_client(user)
    checkout = create_checkout(client)
    create_response = _create_complaint(client, checkout)

    # The internal support agent resolves the complaint, which records their email.
    staff_user = get_user_model().objects.create_user(
        email="support-pii@example.com",
        password="StrongPass123!",
        is_staff=True,
    )
    resolve_response = authenticated_client(staff_user).post(
        f"/api/v1/payments/admin/complaints/{create_response.data['uuid']}/resolve/",
        {
            "status": PaymentComplaintStatus.RESOLVED,
            "resolutionNote": "Support odblokował dostęp i zamyka zgłoszenie.",
        },
        format="json",
    )
    assert resolve_response.status_code == 200

    # Owner reads their own complaint: it is handled, but the handler email is hidden.
    list_response = client.get(f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/")
    assert list_response.status_code == 200
    assert len(list_response.data) == 1
    complaint = list_response.data[0]
    assert complaint["handledAt"] is not None
    assert "handledByEmail" not in complaint

    # The create response payload must also be free of the field.
    assert "handledByEmail" not in create_response.data


def test_admin_complaint_endpoint_still_exposes_handler_email(user):
    """Staff-facing endpoints keep the handler email for support operations."""
    client = authenticated_client(user)
    checkout = create_checkout(client)
    create_response = _create_complaint(client, checkout)

    staff_user = get_user_model().objects.create_user(
        email="support-admin@example.com",
        password="StrongPass123!",
        is_staff=True,
    )
    staff_client = authenticated_client(staff_user)
    resolve_response = staff_client.post(
        f"/api/v1/payments/admin/complaints/{create_response.data['uuid']}/resolve/",
        {
            "status": PaymentComplaintStatus.IN_REVIEW,
            "resolutionNote": "Support weryfikuje zgłoszenie.",
        },
        format="json",
    )

    assert resolve_response.status_code == 200
    assert resolve_response.data["handledByEmail"] == staff_user.email

    list_response = staff_client.get("/api/v1/payments/admin/complaints/?status=IN_REVIEW")
    assert list_response.status_code == 200
    assert list_response.data[0]["handledByEmail"] == staff_user.email
