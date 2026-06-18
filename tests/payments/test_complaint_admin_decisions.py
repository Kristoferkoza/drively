import pytest
from django.contrib.auth import get_user_model

from apps.payments.choices import PaymentComplaintStatus
from apps.users.models import UserNotification, UserNotificationType
from tests.payments.complaint_helpers import authenticated_client, create_checkout

pytestmark = pytest.mark.django_db


def test_staff_can_list_and_move_complaint_to_review(user):
    client = authenticated_client(user)
    checkout = create_checkout(client)
    create_response = client.post(
        f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/",
        {
            "complaintType": "ACCESS_PROBLEM",
            "subject": "Brak dostępu po płatności",
            "message": "Po płatności nadal nie widzę odblokowanej teorii w panelu.",
        },
        format="json",
    )
    staff_user = get_user_model().objects.create_user(
        email="support@example.com",
        password="StrongPass123!",
        is_staff=True,
    )
    staff_client = authenticated_client(staff_user)

    list_response = staff_client.get("/api/v1/payments/admin/complaints/?status=NEW")
    update_response = staff_client.post(
        f"/api/v1/payments/admin/complaints/{create_response.data['uuid']}/resolve/",
        {
            "status": PaymentComplaintStatus.IN_REVIEW,
            "resolutionNote": "Support weryfikuje dostęp w systemie płatności.",
        },
        format="json",
    )

    assert create_response.status_code == 201
    assert list_response.status_code == 200
    assert len(list_response.data) == 1
    assert list_response.data[0]["uuid"] == create_response.data["uuid"]
    assert update_response.status_code == 200
    assert update_response.data["status"] == PaymentComplaintStatus.IN_REVIEW
    assert update_response.data["handledByEmail"] == staff_user.email
    assert update_response.data["handledAt"] is not None
    assert update_response.data["resolvedAt"] is None


def test_staff_resolution_requires_note_for_final_status(user):
    client = authenticated_client(user)
    checkout = create_checkout(client)
    create_response = client.post(
        f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/",
        {
            "complaintType": "REFUND_REQUEST",
            "subject": "Prośba o decyzję",
            "message": "Proszę o rozpatrzenie zgłoszenia i zapisanie decyzji supportu.",
        },
        format="json",
    )
    staff_user = get_user_model().objects.create_user(
        email="support-note@example.com",
        password="StrongPass123!",
        is_staff=True,
    )

    response = authenticated_client(staff_user).post(
        f"/api/v1/payments/admin/complaints/{create_response.data['uuid']}/resolve/",
        {"status": PaymentComplaintStatus.REJECTED, "resolutionNote": ""},
        format="json",
    )

    assert response.status_code == 400


def test_non_staff_cannot_access_complaint_admin_queue(user):
    response = authenticated_client(user).get("/api/v1/payments/admin/complaints/")

    assert response.status_code == 403


def test_staff_resolution_notifies_complaint_owner(user):
    client = authenticated_client(user)
    checkout = create_checkout(client)
    create_response = client.post(
        f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/",
        {
            "complaintType": "OTHER",
            "subject": "Sprawdzenie płatności",
            "message": "Proszę o sprawdzenie statusu tej płatności przez support.",
        },
        format="json",
    )
    staff_user = get_user_model().objects.create_user(
        email="support-notification@example.com",
        password="StrongPass123!",
        is_staff=True,
    )

    response = authenticated_client(staff_user).post(
        f"/api/v1/payments/admin/complaints/{create_response.data['uuid']}/resolve/",
        {
            "status": PaymentComplaintStatus.RESOLVED,
            "resolutionNote": "Support sprawdził płatność i zamyka zgłoszenie.",
        },
        format="json",
    )

    assert response.status_code == 200
    assert UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.PAYMENT_COMPLAINT,
        title="Zgłoszenie płatności zostało rozwiązane",
        status="success",
        action_url=f"/platnosci/{checkout['uuid']}",
    ).exists()


def test_staff_cannot_create_refund_for_non_refund_complaint(user):
    client = authenticated_client(user)
    checkout = create_checkout(client)
    create_response = client.post(
        f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/",
        {
            "complaintType": "ACCESS_PROBLEM",
            "subject": "Brak dostępu po płatności",
            "message": "Po płatności nadal nie widzę dostępu i proszę o weryfikację.",
        },
        format="json",
    )
    staff_user = get_user_model().objects.create_user(
        email="support-access@example.com",
        password="StrongPass123!",
        is_staff=True,
    )

    response = authenticated_client(staff_user).post(
        f"/api/v1/payments/admin/complaints/{create_response.data['uuid']}/resolve/",
        {
            "status": PaymentComplaintStatus.RESOLVED,
            "resolutionNote": "Dostęp został sprawdzony przez support.",
            "createRefund": True,
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["createRefund"][0] == (
        "Automatyczny zwrot jest dostępny tylko dla prośby o zwrot."
    )
