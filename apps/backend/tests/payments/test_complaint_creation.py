import pytest
from django.contrib.auth import get_user_model

from apps.payments.choices import (
    PaymentComplaintStatus,
    PaymentProviderEventType,
)
from apps.payments.models import PaymentComplaint, PaymentProviderEvent
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.api import authenticated_client
from tests.payments.complaint_helpers import create_checkout

pytestmark = pytest.mark.django_db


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
