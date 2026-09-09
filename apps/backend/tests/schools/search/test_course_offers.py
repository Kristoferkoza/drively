import pytest
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.payments.seller_accounts import approve_school_seller_account
from apps.schools.models import (
    CourseTheoryMode,
    DrivingSchool,
    SchoolCourseOffer,
    SchoolCourseTheoryOption,
    SchoolService,
    SchoolServiceFulfillmentType,
    SchoolServiceType,
)
from tests.helpers.schools import create_vehicle

pytestmark = pytest.mark.django_db


def test_course_offer_detail_includes_legal_requirements_and_school_assets():
    category_b = LicenseCategory.objects.get(code="B")
    school = DrivingSchool.objects.create(
        name="OSK Legalny Start",
        city="Warszawa",
        email="kontakt@example.com",
        phone="+48 123 123 123",
        is_registry_verified=True,
    )
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
        theory_hours=30,
        practice_hours=30,
    )
    SchoolCourseTheoryOption.objects.create(
        course_offer=offer,
        mode=CourseTheoryMode.ONLINE,
        name="Teoria zdalna",
        description="Teoria realizowana online.",
        is_default=True,
    )
    SchoolCourseTheoryOption.objects.create(
        course_offer=offer,
        mode=CourseTheoryMode.ON_SITE,
        name="Teoria stacjonarna",
        description="Teoria w sali wykładowej.",
        price_delta=200,
        sort_order=1,
    )

    service_addon = SchoolService.objects.create(
        school=school,
        name="Jazda doszkalająca z katalogu",
        description="Usługa z nowego katalogu usług szkoły.",
        service_type=SchoolServiceType.DRIVING_HOURS,
        fulfillment_type=SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE,
        course_addon_price=170,
        standalone_price=200,
        unit_label="godz.",
        max_quantity=20,
        course_addon_discount_rules=[{"minQuantity": 10, "unitPrice": 160}],
        standalone_discount_rules=[{"minQuantity": 10, "unitPrice": 190}],
        available_as_course_addon=True,
        available_standalone=True,
    )
    service_addon.categories.add(category_b)
    standalone_only_service = SchoolService.objects.create(
        school=school,
        name="Badania lekarskie",
        description="Osobna usługa niewidoczna jako dodatek do kursu.",
        service_type=SchoolServiceType.MEDICAL_EXAM,
        fulfillment_type=SchoolServiceFulfillmentType.SCHEDULED_APPOINTMENT,
        standalone_price=250,
        available_as_course_addon=False,
        available_standalone=True,
    )
    standalone_only_service.categories.add(category_b)
    create_vehicle(school, category_b)

    response = APIClient().get(f"/api/v1/schools/course-offers/{offer.uuid}/")

    assert response.status_code == 200
    assert response.data["category"] == "B"
    assert response.data["requirements"]["minAgeYears"] == 17
    assert response.data["requirements"]["requiresMedicalCertificate"] is True
    # The offer publishes no instructor list: the model behind it was retired
    # and the checkout no longer has a picker to fill from it.
    assert "instructors" not in response.data
    assert response.data["theoryOptions"] == [
        {
            "uuid": str(offer.theory_options.get(mode=CourseTheoryMode.ONLINE).uuid),
            "mode": CourseTheoryMode.ONLINE,
            "name": "Teoria zdalna",
            "description": "Teoria realizowana online.",
            "priceDelta": 0,
            "isDefault": True,
        },
        {
            "uuid": str(offer.theory_options.get(mode=CourseTheoryMode.ON_SITE).uuid),
            "mode": CourseTheoryMode.ON_SITE,
            "name": "Teoria stacjonarna",
            "description": "Teoria w sali wykładowej.",
            "priceDelta": 200,
            "isDefault": False,
        },
    ]
    assert response.data["serviceAddons"] == [
        {
            "uuid": str(service_addon.uuid),
            "name": "Jazda doszkalająca z katalogu",
            "description": "Usługa z nowego katalogu usług szkoły.",
            "serviceType": SchoolServiceType.DRIVING_HOURS,
            "fulfillmentType": SchoolServiceFulfillmentType.DRIVING_HOUR_BALANCE,
            "categories": ["B"],
            "price": 170,
            "unitLabel": "godz.",
            "minQuantity": 1,
            "maxQuantity": 20,
            "discountRules": [{"minQuantity": 10, "unitPrice": 160}],
            "studentPrice": None,
            "studentDiscountRules": [],
            "usesStudentPricing": False,
            "availableAsCourseAddon": True,
            "availableStandalone": True,
        }
    ]


# QA-WEB-083: the public payload used to carry no signal at all about whether
# the school behind the offer can actually take money, so a visitor only found
# out at the very last click of checkout. The offer page reads this field to
# stop the funnel earlier instead.
def test_course_offer_detail_reports_school_cannot_accept_payments_by_default():
    category_b = LicenseCategory.objects.get(code="B")
    school = DrivingSchool.objects.create(name="OSK Bez Konta", city="Warszawa")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
        theory_hours=30,
        practice_hours=30,
    )

    response = APIClient().get(f"/api/v1/schools/course-offers/{offer.uuid}/")

    assert response.status_code == 200
    assert response.data["schoolAcceptsPayments"] is False


def test_course_offer_detail_reports_school_can_accept_payments_once_approved():
    category_b = LicenseCategory.objects.get(code="B")
    school = DrivingSchool.objects.create(name="OSK Zatwierdzony", city="Warszawa")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        base_price=3900,
        theory_hours=30,
        practice_hours=30,
    )
    approve_school_seller_account(school)

    response = APIClient().get(f"/api/v1/schools/course-offers/{offer.uuid}/")

    assert response.status_code == 200
    assert response.data["schoolAcceptsPayments"] is True
