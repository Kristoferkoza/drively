import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    SchoolService,
    SchoolServiceFulfillmentType,
    SchoolServiceOrder,
    SchoolServiceOrderFulfillmentStatus,
    SchoolServiceType,
    SchoolStaffMembership,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_selling_school, create_user
from tests.payments.helpers import school_service_checkout_payload

pytestmark = pytest.mark.django_db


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
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions={"canViewFinances": True},
    )
    service, order = create_paid_service_order(customer, school)

    client = APIClient()
    client.force_authenticate(user=manager)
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
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions={"canManageFinances": True},
    )
    SchoolStaffMembership.objects.create(
        user=viewer,
        school=school,
        permissions={"canViewFinances": True},
    )
    _service, order = create_paid_service_order(customer, school)

    client = APIClient()
    client.force_authenticate(user=viewer)
    forbidden_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/service-orders/{order.uuid}/",
        {"fulfillmentStatus": "COMPLETED"},
        format="json",
    )
    assert forbidden_response.status_code == 403

    client.force_authenticate(user=manager)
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
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions={"canViewFinances": True},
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

    client = APIClient()
    client.force_authenticate(user=manager)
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
