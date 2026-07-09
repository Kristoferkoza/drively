import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    SchoolService,
    SchoolServiceFulfillmentType,
    SchoolServicePurchaseContext,
    SchoolServiceType,
    SchoolStaffMembership,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user, get_category

pytestmark = pytest.mark.django_db


def test_school_services_can_be_listed_by_pricing_staff():
    user = create_user("services-view@example.com")
    school = create_school("OSK Usługi")
    category = get_category("B")
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions={"canViewPricing": True},
    )
    service = SchoolService.objects.create(
        school=school,
        name="Jazda doszkalająca B",
        description="Godzina jazdy poza podstawowym kursem.",
        service_type=SchoolServiceType.DRIVING_HOURS,
        fulfillment_type=SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE,
        course_addon_price=160,
        standalone_price=190,
        unit_label="godz.",
        max_quantity=50,
        course_addon_discount_rules=[{"minQuantity": 10, "unitPrice": 150}],
        standalone_discount_rules=[{"minQuantity": 10, "unitPrice": 180}],
        available_as_course_addon=True,
        available_standalone=True,
    )
    service.categories.add(category)

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/services/")

    assert response.status_code == 200
    assert len(response.data) == 1
    assert response.data[0]["uuid"] == str(service.uuid)
    assert response.data[0]["serviceType"] == SchoolServiceType.DRIVING_HOURS
    assert response.data[0]["fulfillmentType"] == SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE
    assert response.data[0]["categories"] == ["B"]
    assert response.data[0]["courseAddonPrice"] == 160
    assert response.data[0]["standalonePrice"] == 190
    assert response.data[0]["unitLabel"] == "godz."
    assert response.data[0]["maxQuantity"] == 50
    assert response.data[0]["availableAsCourseAddon"] is True
    assert response.data[0]["availableStandalone"] is True


def test_school_service_crud_requires_management_permission():
    manager = create_user("services-manager@example.com")
    viewer = create_user("services-viewer@example.com")
    school = create_school("OSK Usługi CRUD")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    SchoolStaffMembership.objects.create(
        user=viewer,
        school=school,
        permissions={"canViewPricing": True},
    )

    client = APIClient()
    client.force_authenticate(user=viewer)
    forbidden_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/services/",
        {
            "name": "Badania lekarskie",
            "serviceType": "MEDICAL_EXAM",
            "fulfillmentType": "SCHEDULED_APPOINTMENT",
            "standalonePrice": 250,
            "availableStandalone": True,
        },
        format="json",
    )
    assert forbidden_response.status_code == 403

    client.force_authenticate(user=manager)
    create_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/services/",
        {
            "name": "Jazda doszkalająca B",
            "description": "Godzina jazdy z instruktorem.",
            "serviceType": "DRIVING_HOURS",
            "fulfillmentType": "DRIVING_HOUR_BALANCE",
            "categories": ["B"],
            "courseAddonPrice": 170,
            "standalonePrice": 200,
            "unitLabel": "godz.",
            "minQuantity": 1,
            "maxQuantity": 20,
            "courseAddonDiscountRules": [{"minQuantity": 10, "unitPrice": 160}],
            "standaloneDiscountRules": [{"minQuantity": 10, "unitPrice": 190}],
            "availableAsCourseAddon": True,
            "availableStandalone": True,
            "sortOrder": 10,
        },
        format="json",
    )
    assert create_response.status_code == 201
    service_uuid = create_response.data["uuid"]
    assert create_response.data["categories"] == ["B"]
    assert create_response.data["courseAddonDiscountRules"] == [
        {"minQuantity": 10, "unitPrice": 160}
    ]

    update_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/services/{service_uuid}/",
        {
            "standalonePrice": 210,
            "maxQuantity": 30,
            "categories": ["B", "B+E"],
        },
        format="json",
    )
    assert update_response.status_code == 200
    assert update_response.data["standalonePrice"] == 210
    assert update_response.data["maxQuantity"] == 30
    assert update_response.data["categories"] == ["B", "B+E"]

    deactivate_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/services/{service_uuid}/deactivate/"
    )
    assert deactivate_response.status_code == 200
    assert deactivate_response.data["isActive"] is False


def test_school_service_validation_rejects_hidden_or_inconsistent_service():
    manager = create_user("services-validation@example.com")
    school = create_school("OSK Walidacja Usług")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    hidden_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/services/",
        {
            "name": "Ukryta usługa",
            "availableAsCourseAddon": False,
            "availableStandalone": False,
        },
        format="json",
    )
    assert hidden_response.status_code == 400

    quantity_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/services/",
        {
            "name": "Pakiet z błędną ilością",
            "standalonePrice": 300,
            "minQuantity": 5,
            "maxQuantity": 2,
        },
        format="json",
    )
    assert quantity_response.status_code == 400
    assert "maxQuantity" in quantity_response.data

    discount_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/services/",
        {
            "name": "Pakiet z błędnym rabatem",
            "standalonePrice": 300,
            "maxQuantity": 5,
            "standaloneDiscountRules": [{"minQuantity": 10, "unitPrice": 250}],
        },
        format="json",
    )
    assert discount_response.status_code == 400
    assert "standaloneDiscountRules" in discount_response.data

    missing_standalone_price_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/services/",
        {
            "name": "Jazda bez ceny standalone",
            "serviceType": "DRIVING_HOURS",
            "availableStandalone": True,
            "standalonePrice": 0,
        },
        format="json",
    )
    assert missing_standalone_price_response.status_code == 400
    assert "standalonePrice" in missing_standalone_price_response.data

    free_course_addon_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/services/",
        {
            "name": "Badania lekarskie w cenie kursu",
            "serviceType": "MEDICAL_EXAM",
            "fulfillmentType": "SCHEDULED_APPOINTMENT",
            "courseAddonPrice": 0,
            "standalonePrice": 0,
            "availableAsCourseAddon": True,
            "availableStandalone": False,
        },
        format="json",
    )
    assert free_course_addon_response.status_code == 201
    assert free_course_addon_response.data["courseAddonPrice"] == 0
    assert free_course_addon_response.data["availableAsCourseAddon"] is True
    assert free_course_addon_response.data["availableStandalone"] is False

    duplicate_discount_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/services/",
        {
            "name": "Pakiet z powtórzonym progiem",
            "standalonePrice": 300,
            "maxQuantity": 10,
            "standaloneDiscountRules": [
                {"minQuantity": 5, "unitPrice": 280},
                {"minQuantity": 5, "unitPrice": 260},
            ],
        },
        format="json",
    )
    assert duplicate_discount_response.status_code == 400
    assert "standaloneDiscountRules" in duplicate_discount_response.data

    zero_discount_price_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/services/",
        {
            "name": "Pakiet z zerową ceną rabatową",
            "standalonePrice": 300,
            "maxQuantity": 10,
            "standaloneDiscountRules": [{"minQuantity": 5, "unitPrice": 0}],
        },
        format="json",
    )
    assert zero_discount_price_response.status_code == 400
    assert "standaloneDiscountRules" in zero_discount_price_response.data


def test_school_service_discount_rules_are_saved_in_deterministic_order():
    manager = create_user("services-discounts-order@example.com")
    school = create_school("OSK Kolejność Rabatów")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/services/",
        {
            "name": "Jazdy z rabatem ilościowym",
            "serviceType": "DRIVING_HOURS",
            "fulfillmentType": "DRIVING_HOUR_BALANCE",
            "standalonePrice": 220,
            "maxQuantity": 20,
            "standaloneDiscountRules": [
                {"minQuantity": 10, "unitPrice": 190},
                {"minQuantity": 5, "unitPrice": 200},
            ],
            "availableStandalone": True,
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["standaloneDiscountRules"] == [
        {"minQuantity": 5, "unitPrice": 200},
        {"minQuantity": 10, "unitPrice": 190},
    ]


def test_school_service_uses_course_addon_price_for_school_students():
    school = create_school("OSK Ceny Kontekstowe")
    category = get_category("A")
    service = SchoolService.objects.create(
        school=school,
        name="Jazda doszkalająca A",
        service_type=SchoolServiceType.DRIVING_HOURS,
        fulfillment_type=SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE,
        course_addon_price=180,
        standalone_price=200,
        unit_label="godz.",
        max_quantity=20,
        available_as_course_addon=True,
        available_standalone=True,
    )
    service.categories.add(category)

    assert (
        service.get_unit_price_for_quantity(
            1,
            purchase_context=SchoolServicePurchaseContext.STANDALONE,
        )
        == 200
    )
    assert (
        service.get_unit_price_for_quantity(
            1,
            purchase_context=SchoolServicePurchaseContext.STANDALONE,
            has_school_course=True,
        )
        == 180
    )
    assert (
        service.calculate_total_price(
            3,
            purchase_context=SchoolServicePurchaseContext.COURSE_ADDON,
        )
        == 540
    )


def test_school_service_keeps_standalone_price_when_course_addon_is_free():
    school = create_school("OSK Darmowe Badania")
    service = SchoolService.objects.create(
        school=school,
        name="Badania lekarskie",
        service_type=SchoolServiceType.MEDICAL_EXAM,
        fulfillment_type=SchoolServiceFulfillmentType.SCHEDULED_APPOINTMENT,
        course_addon_price=0,
        standalone_price=260,
        available_as_course_addon=True,
        available_standalone=True,
    )

    assert (
        service.get_unit_price_for_quantity(
            1,
            purchase_context=SchoolServicePurchaseContext.COURSE_ADDON,
        )
        == 0
    )
    assert (
        service.get_unit_price_for_quantity(
            1,
            purchase_context=SchoolServicePurchaseContext.STANDALONE,
            has_school_course=True,
        )
        == 260
    )
