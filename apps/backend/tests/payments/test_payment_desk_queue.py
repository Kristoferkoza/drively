from datetime import datetime, time, timedelta

import pytest
from django.utils import timezone

from apps.payments.choices import PaymentComplaintStatus
from apps.payments.models import PaymentCheckoutSession, PaymentComplaint
from tests.helpers.api import authenticated_client
from tests.payments.complaint_helpers import create_checkout
from tests.payments.helpers import create_payment_admin_user

pytestmark = pytest.mark.django_db

QUEUE_URL = "/api/v1/payments/admin/complaints/"


@pytest.fixture
def session(user):
    return PaymentCheckoutSession.objects.get(
        uuid=create_checkout(authenticated_client(user))["uuid"]
    )


def _filed(session, status, *, days_ago, subject):
    complaint = PaymentComplaint.objects.create(
        user=session.user,
        checkout_session=session,
        complaint_type="ACCESS_PROBLEM",
        status=status,
        subject=subject,
        message="Po płatności nadal nie widzę dostępu do teorii.",
        currency=session.currency,
    )
    # Noon keeps the local calendar day stable across a DST change.
    filed_at = timezone.make_aware(
        datetime.combine(timezone.localdate() - timedelta(days=days_ago), time(12))
    )
    PaymentComplaint.objects.filter(pk=complaint.pk).update(created_at=filed_at)
    return complaint


def test_the_open_complaints_link_lists_as_many_as_the_card_counts(session):
    _filed(session, PaymentComplaintStatus.NEW, days_ago=1, subject="Nowa")
    _filed(session, PaymentComplaintStatus.IN_REVIEW, days_ago=2, subject="W weryfikacji")
    _filed(session, PaymentComplaintStatus.RESOLVED, days_ago=3, subject="Rozwiązana")
    staff_client = authenticated_client(create_payment_admin_user())

    summary = staff_client.get("/api/v1/payments/admin/operations/")
    card = next(s for s in summary.data["sections"] if s["code"] == "OPEN_COMPLAINTS")
    queue = staff_client.get(card["actionUrl"].replace("/platnosci/reklamacje", QUEUE_URL))

    assert card["count"] == 2
    assert card["actionUrl"] == "/platnosci/reklamacje?status=OPEN"
    assert queue.status_code == 200
    assert len(queue.data) == card["count"]


def test_the_queue_puts_the_longest_waiting_open_complaint_first(session):
    _filed(session, PaymentComplaintStatus.RESOLVED, days_ago=10, subject="Stara zamknięta")
    _filed(session, PaymentComplaintStatus.NEW, days_ago=1, subject="Świeża otwarta")
    _filed(session, PaymentComplaintStatus.IN_REVIEW, days_ago=5, subject="Stara otwarta")
    _filed(session, PaymentComplaintStatus.REJECTED, days_ago=2, subject="Świeża zamknięta")

    response = authenticated_client(create_payment_admin_user()).get(QUEUE_URL)

    assert [item["subject"] for item in response.data] == [
        "Stara otwarta",
        "Świeża otwarta",
        "Świeża zamknięta",
        "Stara zamknięta",
    ]


def test_an_open_complaint_says_how_long_it_has_waited(session):
    _filed(session, PaymentComplaintStatus.IN_REVIEW, days_ago=3, subject="Otwarta")
    _filed(session, PaymentComplaintStatus.NEW, days_ago=0, subject="Dzisiejsza")
    _filed(session, PaymentComplaintStatus.RESOLVED, days_ago=4, subject="Zamknięta")

    response = authenticated_client(create_payment_admin_user()).get(QUEUE_URL)

    waiting = {item["subject"]: item["waitingDays"] for item in response.data}
    assert waiting == {"Otwarta": 3, "Dzisiejsza": 0, "Zamknięta": None}


def test_the_navigation_tells_the_payment_desk_apart(user):
    staff_client = authenticated_client(create_payment_admin_user())

    assert staff_client.get("/api/v1/dashboard/nav/").data["isPaymentAdmin"] is True
    assert authenticated_client(user).get("/api/v1/dashboard/nav/").data["isPaymentAdmin"] is False
