import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from apps.payments.choices import (
    PaymentCheckoutConsentType,
    PaymentComplaintStatus,
    PaymentProviderEventType,
)
from apps.payments.models import PaymentComplaint, PaymentProviderEvent
from apps.users.models import UserNotification, UserNotificationType

pytestmark = pytest.mark.django_db


SUBSCRIPTION_CHECKOUT_CONSENTS = [
    PaymentCheckoutConsentType.TERMS_AND_CONDITIONS,
    PaymentCheckoutConsentType.REFUND_POLICY,
    PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
    PaymentCheckoutConsentType.SUBSCRIPTION_RENEWAL,
]


def authenticated_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def create_checkout(client):
    response = client.post(
        "/api/v1/payments/checkout-sessions/",
        {
            "priceCode": "theory-monthly",
            "acceptedConsents": SUBSCRIPTION_CHECKOUT_CONSENTS,
        },
        format="json",
    )
    assert response.status_code == 201
    return response.data


def test_user_can_create_payment_complaint_for_own_checkout(user):
    client = authenticated_client(user)
    checkout = create_checkout(client)

    response = client.post(
        f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/",
        {
            "complaintType": "REFUND_REQUEST",
            "subject": "Prośba o zwrot płatności",
            "message": "Proszę o sprawdzenie tej płatności i kontakt w sprawie zwrotu.",
            "requestedAmount": checkout["amount"],
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["complaintType"] == "REFUND_REQUEST"
    assert response.data["status"] == PaymentComplaintStatus.NEW
    assert response.data["requestedAmount"] == checkout["amount"]
    complaint = PaymentComplaint.objects.get(
        user=user,
        checkout_session__uuid=checkout["uuid"],
        subject="Prośba o zwrot płatności",
    )
    assert PaymentProviderEvent.objects.filter(
        checkout_session=complaint.checkout_session,
        event_type=PaymentProviderEventType.COMPLAINT_CREATED,
        payload__complaintUuid=str(complaint.uuid),
    ).exists()


def test_payment_complaint_creation_notifies_user_and_staff(user):
    staff_user = get_user_model().objects.create_user(
        email="complaint-staff@example.com",
        password="StrongPass123!",
        is_staff=True,
    )
    client = authenticated_client(user)
    checkout = create_checkout(client)

    response = client.post(
        f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/",
        {
            "complaintType": "ACCESS_PROBLEM",
            "subject": "Brak dostępu po płatności",
            "message": "Po płatności nadal nie widzę aktywnego dostępu do teorii.",
        },
        format="json",
    )

    assert response.status_code == 201
    assert UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.PAYMENT_COMPLAINT,
        title="Przyjęliśmy zgłoszenie płatności",
        action_url=f"/platnosci/{checkout['uuid']}",
        action_label="Otwórz płatność",
    ).exists()
    assert UserNotification.objects.filter(
        user=staff_user,
        type=UserNotificationType.PAYMENT_COMPLAINT,
        title="Nowe zgłoszenie płatnicze",
        action_url="/platnosci/reklamacje?status=NEW",
        action_label="Otwórz kolejkę",
    ).exists()


def test_payment_checkout_detail_includes_complaints(user):
    client = authenticated_client(user)
    checkout = create_checkout(client)

    create_response = client.post(
        f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/",
        {
            "complaintType": "ACCESS_PROBLEM",
            "subject": "Brak dostępu po płatności",
            "message": "Po odświeżeniu strony nadal nie widzę aktywnego dostępu do teorii.",
        },
        format="json",
    )
    detail_response = client.get(f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/")

    assert create_response.status_code == 201
    assert detail_response.status_code == 200
    assert len(detail_response.data["complaints"]) == 1
    assert detail_response.data["complaints"][0]["complaintType"] == "ACCESS_PROBLEM"


def test_user_cannot_create_complaint_for_other_users_checkout(user):
    owner_client = authenticated_client(user)
    checkout = create_checkout(owner_client)
    other_user = get_user_model().objects.create_user(
        email="other@example.com",
        password="StrongPass123!",
    )

    response = authenticated_client(other_user).post(
        f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/",
        {
            "complaintType": "OTHER",
            "subject": "Nie moje zamówienie",
            "message": "Nie powinienem móc utworzyć zgłoszenia do cudzej płatności.",
        },
        format="json",
    )

    assert response.status_code == 404
    assert PaymentComplaint.objects.filter(user=other_user).count() == 0


def test_payment_complaint_requires_actionable_message(user):
    client = authenticated_client(user)
    checkout = create_checkout(client)

    response = client.post(
        f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/",
        {
            "complaintType": "OTHER",
            "subject": "Hej",
            "message": "Za krótko",
        },
        format="json",
    )

    assert response.status_code == 400
    assert PaymentComplaint.objects.count() == 0


def test_payment_complaint_requested_amount_cannot_exceed_checkout_amount(user):
    client = authenticated_client(user)
    checkout = create_checkout(client)

    response = client.post(
        f"/api/v1/payments/checkout-sessions/{checkout['uuid']}/complaints/",
        {
            "complaintType": "REFUND_REQUEST",
            "subject": "Za wysoka kwota zwrotu",
            "message": "Proszę o zwrot większy niż wartość płatności, co powinno być odrzucone.",
            "requestedAmount": checkout["amount"] + 1,
        },
        format="json",
    )

    assert response.status_code == 400
    assert PaymentComplaint.objects.count() == 0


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
    assert response.data["handledByEmail"] == user.email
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
