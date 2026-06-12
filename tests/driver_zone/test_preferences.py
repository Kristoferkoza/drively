import pytest

from apps.driver_zone.choices import (
    DriverZoneCourseStage,
    DriverZoneJobOfferType,
    DriverZoneLearningCategory,
    DriverZonePreferenceTopic,
)
from apps.driver_zone.models import DriverZoneUserPreference
from tests.driver_zone.helpers import authenticated_client, create_user

pytestmark = pytest.mark.django_db


def test_user_gets_default_driver_zone_preferences():
    user = create_user(email="preferences-default@example.com")
    client = authenticated_client(user)

    response = client.get("/api/v1/driver-zone/preferences/")

    assert response.status_code == 200
    assert response.data["city"] == ""
    assert response.data["courseStage"] == ""
    assert response.data["licenseCategories"] == []
    assert response.data["topics"] == []
    assert response.data["learningCategories"] == []
    assert response.data["jobOfferTypes"] == []
    assert response.data["notifyAboutRecommendations"] is True
    assert DriverZoneUserPreference.objects.filter(user=user).exists()


def test_user_can_update_own_driver_zone_preferences():
    user = create_user(email="preferences-update@example.com")
    client = authenticated_client(user)

    response = client.patch(
        "/api/v1/driver-zone/preferences/",
        {
            "city": "  Warszawa  ",
            "courseStage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "licenseCategories": ["B", "B", "C"],
            "topics": [
                DriverZonePreferenceTopic.EDUCATIONAL_MATERIALS,
                DriverZonePreferenceTopic.JOB_OFFERS,
            ],
            "learningCategories": [DriverZoneLearningCategory.PARKING],
            "jobOfferTypes": [DriverZoneJobOfferType.COURIER],
            "notifyAboutRecommendations": False,
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["city"] == "Warszawa"
    assert response.data["courseStage"] == DriverZoneCourseStage.BEFORE_STATE_EXAM
    assert response.data["licenseCategories"] == ["B", "C"]
    assert response.data["topics"] == [
        DriverZonePreferenceTopic.EDUCATIONAL_MATERIALS,
        DriverZonePreferenceTopic.JOB_OFFERS,
    ]
    assert response.data["learningCategories"] == [DriverZoneLearningCategory.PARKING]
    assert response.data["jobOfferTypes"] == [DriverZoneJobOfferType.COURIER]
    assert response.data["notifyAboutRecommendations"] is False


def test_driver_zone_preferences_require_authentication():
    client = authenticated_client()
    client.force_authenticate(user=None)

    response = client.get("/api/v1/driver-zone/preferences/")

    assert response.status_code == 401


def test_driver_zone_preferences_reject_unknown_topic():
    user = create_user(email="preferences-invalid@example.com")
    client = authenticated_client(user)

    response = client.patch(
        "/api/v1/driver-zone/preferences/",
        {"topics": ["UNKNOWN"]},
        format="json",
    )

    assert response.status_code == 400
    assert "topics" in response.data
