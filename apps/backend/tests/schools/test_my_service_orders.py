import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    SchoolService,
    SchoolServiceFulfillmentType,
    SchoolServiceOrder,
    SchoolServiceOrderFulfillmentStatus,
    SchoolServiceType,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_selling_school, create_user
from tests.payments.helpers import school_service_checkout_payload

pytestmark = pytest.mark.django_db


def create_standalone_service(
    school,
    *,
    name="Badania lekarskie",
    service_type=SchoolServiceType.MEDICAL_EXAM,
    fulfillment_type=SchoolServiceFulfillmentType.SCHEDULED_APPOINTMENT,
):
    return SchoolService.objects.create(
        school=school,
        name=name,
        service_type=service_type,
        fulfillment_type=fulfillment_type,
        standalone_price=250,
        min_quantity=1,
        max_quantity=10,
        available_standalone=True,
    )


def create_paid_service_order(customer, school, **service_kwargs):
    service = create_standalone_service(school, **service_kwargs)
    response = authenticated_client(customer).post(
        "/api/v1/payments/checkout-sessions/",
        school_service_checkout_payload(service.uuid, quantity=2),
        format="json",
    )
    assert response.status_code == 201
    return service, SchoolServiceOrder.objects.get(service=service, user=customer)


def test_user_can_list_own_school_service_orders():
    customer = create_user(
        "my-service-order-customer@example.com",
        first_name="Marta",
        last_name="Kowalska",
    )
    other_customer = create_user("my-service-order-other@example.com")
    school = create_selling_school("OSK Moje Uslugi")
    service, order = create_paid_service_order(customer, school)
    create_paid_service_order(other_customer, school, name="Podstawienie auta")

    response = authenticated_client(customer).get("/api/v1/schools/my-service-orders/")

    assert response.status_code == 200
    assert response.data["ordersTotalCount"] == 1
    assert len(response.data["orders"]) == 1
    item = response.data["orders"][0]
    assert item["uuid"] == str(order.uuid)
    assert item["schoolUuid"] == str(school.uuid)
    assert item["schoolName"] == school.name
    assert item["serviceUuid"] == str(service.uuid)
    assert item["serviceName"] == "Badania lekarskie"
    assert item["status"] == "PAID"
    assert item["serviceType"] == SchoolServiceType.MEDICAL_EXAM
    assert item["fulfillmentType"] == SchoolServiceFulfillmentType.SCHEDULED_APPOINTMENT
    assert item["fulfillmentStatus"] == SchoolServiceOrderFulfillmentStatus.PENDING
    assert item["quantity"] == 2
    assert item["unitLabel"] == "szt."
    assert item["unitPrice"] == 250
    assert item["totalAmount"] == 500
    assert item["sourceLabel"] == "Badania lekarskie x 2 szt."
    assert item["drivingHourBalanceUuid"] is None
    assert "customerEmail" not in item


def test_user_can_read_own_school_service_order_detail_only():
    customer = create_user("my-service-order-detail@example.com")
    other_customer = create_user("my-service-order-detail-other@example.com")
    school = create_selling_school("OSK Moje Szczegoly Uslug")
    _service, order = create_paid_service_order(customer, school)
    _other_service, other_order = create_paid_service_order(
        other_customer,
        school,
        name="Podstawienie auta na egzamin",
    )

    client = authenticated_client(customer)
    response = client.get(f"/api/v1/schools/my-service-orders/{order.uuid}/")
    forbidden_response = client.get(f"/api/v1/schools/my-service-orders/{other_order.uuid}/")

    assert response.status_code == 200
    assert response.data["uuid"] == str(order.uuid)
    assert response.data["schoolName"] == school.name
    assert forbidden_response.status_code == 404


def test_user_service_order_list_filters_by_fulfillment_and_query():
    customer = create_user("my-service-order-filters@example.com")
    school = create_selling_school("OSK Filtry Moich Uslug")
    matching_service, matching_order = create_paid_service_order(
        customer,
        school,
        name="Badania lekarskie",
    )
    create_paid_service_order(
        customer,
        school,
        name="Podstawienie auta na egzamin",
        service_type=SchoolServiceType.EXAM_CAR_RENTAL,
    )
    matching_order.mark_fulfillment_status(
        SchoolServiceOrderFulfillmentStatus.IN_PROGRESS,
        note="Czekamy na termin partnera medycznego.",
    )

    response = authenticated_client(customer).get(
        "/api/v1/schools/my-service-orders/",
        {
            "fulfillmentStatus": "IN_PROGRESS",
            "serviceType": "MEDICAL_EXAM",
            "q": "badania",
        },
    )

    assert response.status_code == 200
    assert response.data["ordersTotalCount"] == 1
    item = response.data["orders"][0]
    assert item["uuid"] == str(matching_order.uuid)
    assert item["serviceUuid"] == str(matching_service.uuid)
    assert item["fulfillmentStatus"] == SchoolServiceOrderFulfillmentStatus.IN_PROGRESS
    assert item["fulfillmentNote"] == "Czekamy na termin partnera medycznego."


def test_my_school_service_orders_require_authentication():
    response = APIClient().get("/api/v1/schools/my-service-orders/")

    assert response.status_code == 401
