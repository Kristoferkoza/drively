from datetime import date, datetime, time

import pytest
from django.utils import timezone

from apps.schools.models import (
    SchoolService,
    SchoolServiceFulfillmentType,
    SchoolServiceOrder,
    SchoolServiceOrderFulfillmentStatus,
    SchoolServiceType,
    SchoolStaffDataScope,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_selling_school,
    create_user,
)
from tests.payments.helpers import school_service_checkout_payload

pytestmark = pytest.mark.django_db


def _at(year, month, day):
    return timezone.make_aware(datetime.combine(date(year, month, day), time(12, 0)))


def create_manual_service(school, name="Badania lekarskie"):
    return SchoolService.objects.create(
        school=school,
        name=name,
        service_type=SchoolServiceType.MEDICAL_EXAM,
        fulfillment_type=SchoolServiceFulfillmentType.SCHEDULED_APPOINTMENT,
        standalone_price=250,
        min_quantity=1,
        max_quantity=1,
        available_standalone=True,
    )


def create_paid_service_order(customer, school, *, service_name="Badania lekarskie"):
    service = create_manual_service(school, name=service_name)
    response = authenticated_client(customer).post(
        "/api/v1/payments/checkout-sessions/",
        school_service_checkout_payload(service.uuid),
        format="json",
    )
    assert response.status_code == 201
    return service, SchoolServiceOrder.objects.get(service=service, user=customer)


def test_school_service_orders_can_be_listed_by_finance_staff():
    customer = create_user(
        "service-order-customer@example.com",
        first_name="Marta",
        last_name="Nowak",
    )
    manager = create_user("service-order-manager@example.com")
    school = create_selling_school("OSK Zamowienia Uslug")
    create_membership(
        manager,
        school,
        {"canViewFinances": True},
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    service, order = create_paid_service_order(customer, school)

    client = authenticated_client(manager)
    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/service-orders/")

    assert response.status_code == 200
    assert response.data["ordersTotalCount"] == 1
    assert len(response.data["orders"]) == 1
    item = response.data["orders"][0]
    assert item["uuid"] == str(order.uuid)
    assert item["customerName"] == "Marta Nowak"
    assert item["customerEmail"] == customer.email
    assert item["serviceUuid"] == str(service.uuid)
    assert item["serviceName"] == "Badania lekarskie"
    assert item["status"] == "PAID"
    assert item["serviceType"] == SchoolServiceType.MEDICAL_EXAM
    assert item["fulfillmentType"] == SchoolServiceFulfillmentType.SCHEDULED_APPOINTMENT
    assert item["fulfillmentStatus"] == SchoolServiceOrderFulfillmentStatus.PENDING
    assert item["quantity"] == 1
    assert item["unitPrice"] == 250
    assert item["totalAmount"] == 250
    assert item["drivingHourBalanceUuid"] is None


def test_school_service_order_fulfillment_can_be_updated_by_finance_manager():
    customer = create_user("service-order-fulfillment-customer@example.com")
    manager = create_user("service-order-fulfillment-manager@example.com")
    viewer = create_user("service-order-fulfillment-viewer@example.com")
    school = create_selling_school("OSK Realizacja Uslug")
    create_membership(manager, school, {"canManageFinances": True})
    create_membership(
        viewer,
        school,
        {"canViewFinances": True},
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    _service, order = create_paid_service_order(customer, school)

    client = authenticated_client(viewer)
    forbidden_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/service-orders/{order.uuid}/",
        {"fulfillmentStatus": "COMPLETED"},
        format="json",
    )
    assert forbidden_response.status_code == 403

    client = authenticated_client(manager)
    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/service-orders/{order.uuid}/",
        {
            "fulfillmentStatus": "COMPLETED",
            "fulfillmentNote": "Badanie umówione i potwierdzone telefonicznie.",
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["fulfillmentStatus"] == "COMPLETED"
    assert response.data["fulfillmentNote"] == "Badanie umówione i potwierdzone telefonicznie."
    assert response.data["fulfilledAt"] is not None
    order.refresh_from_db()
    assert order.fulfillment_status == SchoolServiceOrderFulfillmentStatus.COMPLETED
    assert order.fulfillment_note == "Badanie umówione i potwierdzone telefonicznie."
    assert order.fulfilled_at is not None


def test_school_service_order_list_filters_by_status_and_search_query():
    matching_customer = create_user("matching-service-order@example.com")
    other_customer = create_user("other-service-order@example.com")
    manager = create_user("service-order-filter-manager@example.com")
    school = create_selling_school("OSK Filtry Uslug")
    create_membership(
        manager,
        school,
        {"canViewFinances": True},
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    matching_service, matching_order = create_paid_service_order(
        matching_customer,
        school,
    )
    other_service, _other_order = create_paid_service_order(
        other_customer,
        school,
        service_name="Podstawienie auta na egzamin",
    )
    other_service.service_type = SchoolServiceType.EXAM_CAR_RENTAL
    other_service.save(update_fields=("service_type", "updated_at"))
    matching_order.mark_fulfillment_status(SchoolServiceOrderFulfillmentStatus.IN_PROGRESS)

    client = authenticated_client(manager)
    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/service-orders/",
        {
            "fulfillmentStatus": "IN_PROGRESS",
            "q": "badania",
        },
    )

    assert response.status_code == 200
    assert response.data["ordersTotalCount"] == 1
    assert response.data["orders"][0]["uuid"] == str(matching_order.uuid)
    assert response.data["orders"][0]["serviceUuid"] == str(matching_service.uuid)


def test_school_service_order_list_sorts_and_filters_by_the_purchase_date():
    manager = create_user("service-order-sort-manager@example.com")
    school = create_selling_school("OSK Sortowanie Uslug")
    create_membership(
        manager,
        school,
        {"canViewFinances": True},
        data_scope=SchoolStaffDataScope.SCHOOL,
    )
    _service, early = create_paid_service_order(
        create_user("early-order@example.com"), school, service_name="Wczesna"
    )
    _service, late = create_paid_service_order(
        create_user("late-order@example.com"), school, service_name="Późna"
    )
    _service, unpaid = create_paid_service_order(
        create_user("unpaid-order@example.com"), school, service_name="Nieopłacona"
    )
    _service, foreign = create_paid_service_order(
        create_user("foreign-order@example.com"), create_selling_school("OSK Obca Szkola")
    )
    SchoolServiceOrder.objects.filter(pk=early.pk).update(paid_at=_at(2026, 3, 2), total_amount=900)
    SchoolServiceOrder.objects.filter(pk=late.pk).update(paid_at=_at(2026, 3, 20), total_amount=100)
    # Never paid, so its purchase is the moment it was placed.
    SchoolServiceOrder.objects.filter(pk=unpaid.pk).update(
        paid_at=None, created_at=_at(2026, 3, 10), total_amount=500
    )
    SchoolServiceOrder.objects.filter(pk=foreign.pk).update(paid_at=_at(2026, 3, 15))
    client = authenticated_client(manager)
    url = f"/api/v1/schools/memberships/{school.uuid}/service-orders/"

    def listed(**params):
        response = client.get(url, params)
        assert response.status_code == 200
        return [item["uuid"] for item in response.data["orders"]]

    early_uuid, late_uuid, unpaid_uuid = str(early.uuid), str(late.uuid), str(unpaid.uuid)
    assert listed() == [late_uuid, unpaid_uuid, early_uuid]
    assert listed(sortBy="purchased-asc") == [early_uuid, unpaid_uuid, late_uuid]
    assert listed(sortBy="amount-desc") == [early_uuid, unpaid_uuid, late_uuid]
    assert listed(sortBy="amount-asc", limit=1, offset=1) == [unpaid_uuid]
    assert listed(sortBy="unknown-desc") == [late_uuid, unpaid_uuid, early_uuid]
    assert listed(dateFrom="2026-03-05", dateTo="2026-03-20") == [late_uuid, unpaid_uuid]

    response = client.get(url, {"dateFrom": "15.03.2026"})
    assert response.status_code == 400
    assert "dateFrom" in response.data
