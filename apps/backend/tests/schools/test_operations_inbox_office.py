"""A paid service and a join request come back to the school through the inbox, with their age."""

from datetime import datetime, timedelta

import pytest
from django.utils import timezone

from apps.payments.choices import PaymentAccessMode, PaymentProductType
from apps.payments.models import PaymentCheckoutSession, PaymentProduct
from apps.schools.models import (
    OperationsInboxEventType,
    SchoolService,
    SchoolServiceFulfillmentType,
    SchoolServiceOrder,
    SchoolServiceOrderFulfillmentStatus,
    SchoolServiceOrderStatus,
    SchoolServiceType,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.selectors.operations_inbox import PROVIDERS
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user

pytestmark = pytest.mark.django_db


def _paid_order(school, buyer, *, ref, paid_days_ago, fulfillment_status):
    service = SchoolService.objects.create(
        school=school,
        name=f"Badanie lekarskie {ref}",
        service_type=SchoolServiceType.MEDICAL_EXAM,
        fulfillment_type=SchoolServiceFulfillmentType.MANUAL_FULFILLMENT,
        standalone_price=25000,
        available_standalone=True,
    )
    product = PaymentProduct.objects.create(
        code=f"inbox-office-{ref}",
        name="Produkt testowy",
        product_type=PaymentProductType.COURSE_ENROLLMENT,
        access_mode=PaymentAccessMode.ONE_TIME,
    )
    session = PaymentCheckoutSession.objects.create(
        user=buyer,
        product=product,
        product_type=product.product_type,
        access_mode=product.access_mode,
        provider_reference=f"INBOX-OFFICE-{ref}",
        amount=25000,
        platform_commission_rate="5.00",
    )
    return SchoolServiceOrder.objects.create(
        user=buyer,
        school=school,
        service=service,
        checkout_session=session,
        status=SchoolServiceOrderStatus.PAID,
        fulfillment_status=fulfillment_status,
        service_type=SchoolServiceType.MEDICAL_EXAM,
        fulfillment_type=SchoolServiceFulfillmentType.MANUAL_FULFILLMENT,
        quantity=1,
        unit_price=25000,
        total_amount=25000,
        paid_at=timezone.now() - timedelta(days=paid_days_ago),
    )


def _inbox_items(client, school, event_type):
    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/operations/inbox/")
    assert response.status_code == 200
    return [item for item in response.data["items"] if item["eventType"] == event_type]


def test_a_paid_undelivered_service_waits_in_the_inbox_and_on_the_orders_tab():
    school = create_school("OSK Usługi w skrzynce")
    owner = create_user("inbox-office-owner@example.com")
    create_membership(owner, school, MANAGER_WORK_PERMISSIONS)
    buyer = create_user("inbox-office-buyer@example.com", first_name="Ola", last_name="Kupująca")
    waiting = _paid_order(
        school,
        buyer,
        ref="waiting",
        paid_days_ago=3,
        fulfillment_status=SchoolServiceOrderFulfillmentStatus.PENDING,
    )
    started = _paid_order(
        school,
        buyer,
        ref="started",
        paid_days_ago=1,
        fulfillment_status=SchoolServiceOrderFulfillmentStatus.IN_PROGRESS,
    )
    _paid_order(
        school,
        buyer,
        ref="done",
        paid_days_ago=5,
        fulfillment_status=SchoolServiceOrderFulfillmentStatus.COMPLETED,
    )
    client = authenticated_client(owner)

    items = _inbox_items(
        client, school, OperationsInboxEventType.SERVICE_ORDER_AWAITING_FULFILLMENT
    )

    assert {item["subjectUuid"] for item in items} == {str(waiting.uuid), str(started.uuid)}
    item = next(item for item in items if item["subjectUuid"] == str(waiting.uuid))
    # Its age runs from the payment, which is what the row counts days from.
    assert item["bucket"] == "OVERDUE"
    assert item["dueAt"] == item["stateSince"]
    assert item["title"] == "Usługa do realizacji: Badanie lekarskie waiting"
    assert item["student"]["name"] == "Ola Kupująca"

    orders = client.get(f"/api/v1/schools/memberships/{school.uuid}/service-orders/")
    assert orders.status_code == 200
    assert orders.data["awaitingFulfillmentCount"] == 2


def test_the_service_item_needs_the_finances_view():
    school = create_school("OSK Usługi bez finansów")
    instructor = create_membership(
        create_user("inbox-office-instructor@example.com"), school, INSTRUCTOR_WORK_PERMISSIONS
    )
    permission_check, _provider = PROVIDERS[
        OperationsInboxEventType.SERVICE_ORDER_AWAITING_FULFILLMENT
    ]

    assert permission_check(instructor) is False


def test_a_join_request_notifies_who_decides_once_and_waits_in_their_inbox():
    school = create_school("OSK Prośby w skrzynce")
    owner = create_user("inbox-office-decider@example.com")
    create_membership(owner, school, MANAGER_WORK_PERMISSIONS)
    instructor = create_membership(
        create_user("inbox-office-colleague@example.com"), school, INSTRUCTOR_WORK_PERMISSIONS
    )
    candidate = create_user(
        "inbox-office-candidate@example.com", first_name="Adam", last_name="Kandydat"
    )
    candidate_client = authenticated_client(candidate)

    first = candidate_client.post(
        "/api/v1/schools/join-requests/", {"code": school.join_code}, format="json"
    )
    again = candidate_client.post(
        "/api/v1/schools/join-requests/", {"code": school.join_code}, format="json"
    )

    assert first.status_code == 201
    assert again.status_code == 200
    received = UserNotification.objects.filter(
        type=UserNotificationType.SCHOOL_JOIN_REQUEST_RECEIVED
    )
    # Only the person who can decide, and once although the code came twice.
    assert [notification.user_id for notification in received] == [owner.id]
    assert received.get().action_url == f"/szkoly/{school.slug}/pracownicy/oczekujacy"

    items = _inbox_items(
        authenticated_client(owner), school, OperationsInboxEventType.STAFF_JOIN_REQUEST_PENDING
    )
    assert len(items) == 1
    assert items[0]["title"] == "Prośba o dołączenie do kadry: Adam Kandydat"
    assert items[0]["dueAt"] is not None
    permission_check, _provider = PROVIDERS[OperationsInboxEventType.STAFF_JOIN_REQUEST_PENDING]
    assert permission_check(instructor) is False


def _course_with_installments(school, email, installments, *, first_name="Jan"):
    from apps.schools.models import CourseInstallment
    from tests.helpers.schools import create_enrollment

    enrollment = create_enrollment(
        user=create_user(email, first_name=first_name, last_name="Dłużny"),
        school=school,
        total_price=3000,
        started_at=timezone.localdate() - timedelta(days=60),
    )
    today = timezone.localdate()
    for amount, due_in_days, paid in installments:
        CourseInstallment.objects.create(
            enrollment=enrollment,
            amount=amount,
            due_on=today + timedelta(days=due_in_days),
            paid_at=timezone.now() if paid else None,
        )
    return enrollment


def test_an_overdue_instalment_puts_the_course_in_the_inbox_with_its_overdue_amount():
    from apps.schools.models import SchoolStaffMembership
    from apps.schools.selectors.course_settlement import get_course_settlement
    from apps.schools.selectors.operations_inbox import count_school_operations_inbox

    school = create_school("OSK Zaległe raty")
    owner = create_user("inbox-office-payments@example.com")
    create_membership(owner, school, MANAGER_WORK_PERMISSIONS)
    late = _course_with_installments(
        school,
        "inbox-late-payer@example.com",
        [(400, -40, True), (500, -12, False), (700, -3, False), (900, 25, False)],
        first_name="Ola",
    )
    _course_with_installments(
        school, "inbox-on-time-payer@example.com", [(500, -10, True), (500, 20, False)]
    )
    other = create_school("OSK Cudze raty")
    _course_with_installments(other, "inbox-other-payer@example.com", [(500, -5, False)])

    items = _inbox_items(
        authenticated_client(owner), school, OperationsInboxEventType.PAYMENT_OVERDUE
    )

    assert len(items) == 1
    item = items[0]
    assert get_course_settlement(late)["overdue"] == 1200
    assert item["title"] == "Zaległa płatność: 1200 zł"
    assert item["bucket"] == "OVERDUE"
    assert item["urgent"] is True
    # Late from the oldest unpaid instalment, not the newest.
    due_at = timezone.localtime(datetime.fromisoformat(item["dueAt"]))
    assert due_at.date() == timezone.localdate() - timedelta(days=12)
    assert item["subjectUuid"] == item["enrollmentUuid"] == str(late.uuid)
    assert item["student"]["name"] == "Ola Dłużny"

    membership = SchoolStaffMembership.objects.get(user=owner, school=school)
    assert count_school_operations_inbox(membership)["operationsInboxOverdueCount"] >= 1


def test_the_overdue_payment_item_needs_the_finances_view():
    school = create_school("OSK Raty bez finansów")
    instructor = create_membership(
        create_user("inbox-payments-instructor@example.com"), school, INSTRUCTOR_WORK_PERMISSIONS
    )
    manager = create_membership(
        create_user("inbox-payments-manager@example.com"), school, MANAGER_WORK_PERMISSIONS
    )
    permission_check, _provider = PROVIDERS[OperationsInboxEventType.PAYMENT_OVERDUE]

    assert permission_check(instructor) is False
    assert permission_check(manager) is True
