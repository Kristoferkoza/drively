import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    SchoolCourseOffer,
    SchoolService,
    SchoolServiceFulfillmentType,
    SchoolServiceType,
)
from tests.helpers.schools import create_school, get_category

pytestmark = pytest.mark.django_db


def test_public_school_detail_includes_standalone_services_only():
    category_b = get_category("B")
    category_a = get_category("A")
    school = create_school("OSK Publiczne Usługi")
    SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )
    standalone_service = SchoolService.objects.create(
        school=school,
        name="Pakiet 10 godzin doszkalających",
        description="Pakiet jazd kupowany poza kursem.",
        service_type=SchoolServiceType.DRIVING_HOURS,
        fulfillment_type=SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE,
        course_addon_price=150,
        standalone_price=170,
        unit_label="godz.",
        min_quantity=10,
        max_quantity=10,
        course_addon_discount_rules=[{"minQuantity": 10, "unitPrice": 150}],
        standalone_discount_rules=[{"minQuantity": 10, "unitPrice": 170}],
        available_as_course_addon=True,
        available_standalone=True,
    )
    standalone_service.categories.add(category_b)
    course_only_service = SchoolService.objects.create(
        school=school,
        name="Rozszerzone materiały do kursu",
        description="Dodatek dostępny wyłącznie podczas zakupu kursu.",
        service_type=SchoolServiceType.MATERIALS,
        fulfillment_type=SchoolServiceFulfillmentType.MANUAL_FULFILLMENT,
        course_addon_price=80,
        standalone_price=0,
        available_as_course_addon=True,
        available_standalone=False,
    )
    course_only_service.categories.add(category_b)
    inactive_service = SchoolService.objects.create(
        school=school,
        name="Nieaktywna usługa",
        standalone_price=100,
        available_standalone=True,
        is_active=False,
    )
    inactive_service.categories.add(category_a)
    price_missing_service = SchoolService.objects.create(
        school=school,
        name="Usługa standalone bez ceny",
        description="Nie powinna być widoczna jako płatny osobny zakup.",
        standalone_price=0,
        available_standalone=True,
    )
    price_missing_service.categories.add(category_b)

    response = APIClient().get(f"/api/v1/schools/public/{school.uuid}/")

    assert response.status_code == 200
    assert response.data["standaloneServices"] == [
        {
            "uuid": str(standalone_service.uuid),
            "name": "Pakiet 10 godzin doszkalających",
            "description": "Pakiet jazd kupowany poza kursem.",
            "serviceType": SchoolServiceType.DRIVING_HOURS,
            "fulfillmentType": SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE,
            "categories": ["B"],
            "price": 170,
            "unitLabel": "godz.",
            "minQuantity": 10,
            "maxQuantity": 10,
            "discountRules": [{"minQuantity": 10, "unitPrice": 170}],
            "availableAsCourseAddon": True,
            "availableStandalone": True,
        }
    ]


def test_public_course_offer_service_addons_are_filtered_by_offer_category():
    category_b = get_category("B")
    category_a = get_category("A")
    school = create_school("OSK Usługi Kategorii")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
    )
    universal_service = SchoolService.objects.create(
        school=school,
        name="Badania lekarskie",
        description="Usługa bez ograniczenia do kategorii.",
        service_type=SchoolServiceType.MEDICAL_EXAM,
        fulfillment_type=SchoolServiceFulfillmentType.SCHEDULED_APPOINTMENT,
        course_addon_price=240,
        standalone_price=260,
        available_as_course_addon=True,
        available_standalone=True,
        sort_order=1,
    )
    category_service = SchoolService.objects.create(
        school=school,
        name="Jazda doszkalająca B",
        description="Dodatek tylko dla kategorii B.",
        service_type=SchoolServiceType.DRIVING_HOURS,
        fulfillment_type=SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE,
        course_addon_price=180,
        standalone_price=200,
        unit_label="godz.",
        max_quantity=20,
        available_as_course_addon=True,
        available_standalone=True,
        sort_order=2,
    )
    category_service.categories.add(category_b)
    other_category_service = SchoolService.objects.create(
        school=school,
        name="Jazda doszkalająca A",
        description="Dodatek dla innej kategorii.",
        service_type=SchoolServiceType.DRIVING_HOURS,
        fulfillment_type=SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE,
        course_addon_price=190,
        standalone_price=210,
        available_as_course_addon=True,
        available_standalone=True,
        sort_order=3,
    )
    other_category_service.categories.add(category_a)

    response = APIClient().get(f"/api/v1/schools/course-offers/{offer.uuid}/")

    assert response.status_code == 200
    assert [service["uuid"] for service in response.data["serviceAddons"]] == [
        str(universal_service.uuid),
        str(category_service.uuid),
    ]
    assert response.data["serviceAddons"][0]["price"] == 240
    assert response.data["serviceAddons"][1]["price"] == 180
