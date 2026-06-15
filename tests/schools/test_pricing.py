import pytest
from rest_framework.test import APIClient

from apps.schools.models import SchoolCourseOffer, SchoolStaffMembership
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user, get_category

pytestmark = pytest.mark.django_db


def test_school_course_offers_can_be_listed_by_pricing_staff():
    user = create_user("pricing-view@example.com")
    school = create_school("OSK Cennik")
    category = get_category("B")
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions={"canViewPricing": True},
    )
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category,
        name="Kurs podstawowy",
        base_price=3200,
        theory_hours=30,
        practice_hours=30,
    )
    offer.extras.create(
        name="Jazda dodatkowa",
        description="60 minut z instruktorem",
        price=180,
    )

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/course-offers/")

    assert response.status_code == 200
    assert len(response.data) == 1
    assert response.data[0]["uuid"] == str(offer.uuid)
    assert response.data[0]["category"] == "B"
    assert response.data[0]["basePrice"] == 3200
    assert response.data[0]["extras"][0]["name"] == "Jazda dodatkowa"
    assert response.data[0]["extras"][0]["minQuantity"] == 1
    assert response.data[0]["extras"][0]["maxQuantity"] == 1

def test_school_course_offer_crud_requires_management_permission():
    manager = create_user("pricing-manager@example.com")
    viewer = create_user("pricing-viewer@example.com")
    school = create_school("OSK CRUD Cennika")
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
        f"/api/v1/schools/memberships/{school.uuid}/course-offers/",
        {
            "category": "B",
            "name": "Kurs podstawowy",
            "basePrice": 3300,
            "theoryHours": 30,
            "practiceHours": 30,
        },
        format="json",
    )
    assert forbidden_response.status_code == 403

    client.force_authenticate(user=manager)
    create_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/course-offers/",
        {
            "category": "B",
            "name": "Kurs podstawowy",
            "basePrice": 3300,
            "theoryHours": 30,
            "practiceHours": 30,
            "installmentsAvailable": True,
            "acceptsEnrollments": True,
            "extras": [
                {
                    "name": "Jazda dodatkowa",
                    "description": "60 minut z instruktorem",
                    "price": 180,
                    "unitLabel": "godz.",
                    "minQuantity": 1,
                    "maxQuantity": 10,
                    "quantityStep": 1,
                    "discountRules": [{"minQuantity": 5, "unitPrice": 170}],
                    "isActive": True,
                }
            ],
        },
        format="json",
    )
    assert create_response.status_code == 201
    offer_uuid = create_response.data["uuid"]
    extra_uuid = create_response.data["extras"][0]["uuid"]

    update_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/course-offers/{offer_uuid}/",
        {
            "basePrice": 3500,
            "extras": [
                {
                    "uuid": extra_uuid,
                    "name": "Jazda dodatkowa premium",
                    "description": "90 minut z instruktorem",
                    "price": 250,
                    "unitLabel": "godz.",
                    "minQuantity": 1,
                    "maxQuantity": 12,
                    "quantityStep": 1,
                    "discountRules": [{"minQuantity": 6, "unitPrice": 220}],
                    "isActive": True,
                }
            ],
        },
        format="json",
    )
    assert update_response.status_code == 200
    assert update_response.data["basePrice"] == 3500
    assert update_response.data["extras"][0]["name"] == "Jazda dodatkowa premium"
    assert update_response.data["extras"][0]["unitLabel"] == "godz."
    assert update_response.data["extras"][0]["maxQuantity"] == 12
    assert update_response.data["extras"][0]["discountRules"] == [
        {"minQuantity": 6, "unitPrice": 220}
    ]

    deactivate_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/course-offers/{offer_uuid}/deactivate/"
    )
    assert deactivate_response.status_code == 200
    assert deactivate_response.data["isActive"] is False
    assert deactivate_response.data["acceptsEnrollments"] is False
