from datetime import timedelta

import pytest
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneCourseStage,
    DriverZoneJobOfferType,
    DriverZoneLearningCategory,
    DriverZonePostKind,
    DriverZonePreferenceTopic,
)
from apps.driver_zone.models import DriverZoneUserPreference
from tests.driver_zone.helpers import authenticated_client, create_post, create_user

pytestmark = pytest.mark.django_db


def test_driver_zone_recommendations_use_user_preferences():
    user = create_user(email="recommendations@example.com")
    DriverZoneUserPreference.objects.create(
        user=user,
        city="Warszawa",
        course_stage=DriverZoneCourseStage.BEFORE_STATE_EXAM,
        license_categories=["B"],
        topics=[DriverZonePreferenceTopic.LEGAL_UPDATES],
        learning_categories=[DriverZoneLearningCategory.PARKING],
        job_offer_types=[DriverZoneJobOfferType.DELIVERY_DRIVER],
    )
    matching_material = create_post(
        title="Parkowanie przed egzaminem",
        learning_category=DriverZoneLearningCategory.PARKING,
        course_stage=DriverZoneCourseStage.BEFORE_STATE_EXAM,
        rating_average=4.8,
    )
    create_post(
        title="Materiał dla innej kategorii",
        license_category="C",
        learning_category=DriverZoneLearningCategory.FIRST_AID,
        course_stage=DriverZoneCourseStage.BEFORE_COURSE,
    )
    matching_job = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Dostawca kat. B w Warszawie",
        city="Warszawa",
        license_category="B",
        job_offer_type=DriverZoneJobOfferType.DELIVERY_DRIVER,
        expires_at=timezone.now() + timedelta(days=20),
    )
    create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kierowca C+E w Poznaniu",
        city="Poznań",
        license_category="C+E",
        expires_at=timezone.now() + timedelta(days=20),
    )
    matching_legal_update = create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title="Zmiana organizacji egzaminów w Warszawie",
        city="Warszawa",
        license_category="B",
        is_legal_alert=True,
    )
    client = authenticated_client(user)

    response = client.get("/api/v1/driver-zone/recommendations/")

    assert response.status_code == 200
    assert response.data["preferenceSummary"]["hasPreferences"] is True
    assert response.data["preferenceSummary"]["city"] == "Warszawa"
    sections = {section["id"]: section for section in response.data["sections"]}
    assert [item["uuid"] for item in sections["MATERIALS"]["items"]][:1] == [
        str(matching_material.uuid),
    ]
    assert [item["uuid"] for item in sections["JOB_OFFERS"]["items"]][:1] == [
        str(matching_job.uuid),
    ]
    assert [item["uuid"] for item in sections["LEGAL_UPDATES"]["items"]][:1] == [
        str(matching_legal_update.uuid),
    ]


def test_driver_zone_recommendations_create_default_preferences():
    user = create_user(email="recommendations-default@example.com")
    create_post(title="Polecany materiał", is_featured=True)
    client = authenticated_client(user)

    response = client.get("/api/v1/driver-zone/recommendations/")

    assert response.status_code == 200
    assert response.data["preferenceSummary"]["hasPreferences"] is False
    assert DriverZoneUserPreference.objects.filter(user=user).exists()
    assert len(response.data["sections"]) == 3


def test_driver_zone_recommendations_require_authentication():
    client = authenticated_client()
    client.force_authenticate(user=None)

    response = client.get("/api/v1/driver-zone/recommendations/")

    assert response.status_code == 401


def test_recommendations_skip_job_offers_when_user_is_not_interested():
    user = create_user(email="recommendations-no-jobs@example.com")
    client = authenticated_client(user)
    DriverZoneUserPreference.objects.create(
        user=user,
        city="Warszawa",
        license_categories=["B"],
        interested_in_job_offers=False,
    )

    response = client.get("/api/v1/driver-zone/recommendations/")

    assert response.status_code == 200
    summary = response.data["preferenceSummary"]
    assert summary["interestedInJobOffers"] is False

    job_section = next(
        section
        for section in response.data["sections"]
        if section["id"] == "JOB_OFFERS"
    )
    assert job_section["items"] == []
    assert job_section["totalCount"] == 0
