from datetime import timedelta

import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneJobContractType,
    DriverZoneJobExperienceLevel,
    DriverZoneJobOfferType,
    DriverZoneJobWorkMode,
    DriverZonePostKind,
)
from apps.driver_zone.models import DriverZoneJobAlert
from apps.users.models import UserNotification, UserNotificationType
from tests.driver_zone.helpers import authenticated_client, create_post, create_user

pytestmark = pytest.mark.django_db


def test_user_can_create_and_list_job_alerts():
    user = create_user(email="job-alert-owner@example.com")
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/driver-zone/job-alerts/",
        {
            "name": "Kat. B Warszawa",
            "city": "Warszawa",
            "licenseCategory": "b",
            "jobOfferType": DriverZoneJobOfferType.DELIVERY_DRIVER,
            "jobContractType": DriverZoneJobContractType.EMPLOYMENT_CONTRACT,
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
            "jobExperienceLevel": DriverZoneJobExperienceLevel.NO_EXPERIENCE,
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["name"] == "Kat. B Warszawa"
    assert response.data["licenseCategory"] == "B"
    assert response.data["isActive"] is True

    list_response = client.get("/api/v1/driver-zone/job-alerts/")

    assert list_response.status_code == 200
    assert list_response.data["items"][0]["uuid"] == response.data["uuid"]


def test_job_alert_requires_at_least_one_filter():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/job-alerts/",
        {"name": "Za szeroki alert"},
        format="json",
    )

    assert response.status_code == 400
    assert "co najmniej jeden warunek" in response.data["nonFieldErrors"][0]


def test_user_can_disable_own_job_alert():
    user = create_user(email="job-alert-disable@example.com")
    alert = DriverZoneJobAlert.objects.create(
        user=user,
        name="Aktywny alert",
        city="Kraków",
    )
    client = authenticated_client(user)

    response = client.patch(
        f"/api/v1/driver-zone/job-alerts/{alert.uuid}/",
        {"isActive": False},
        format="json",
    )

    assert response.status_code == 200
    alert.refresh_from_db()
    assert alert.is_active is False


def test_user_cannot_access_someone_elses_job_alert():
    owner = create_user(email="job-alert-real-owner@example.com")
    other_user = create_user(email="job-alert-other-user@example.com")
    alert = DriverZoneJobAlert.objects.create(
        user=owner,
        name="Cudzy alert",
        city="Gdańsk",
    )
    client = authenticated_client(other_user)

    response = client.patch(
        f"/api/v1/driver-zone/job-alerts/{alert.uuid}/",
        {"isActive": False},
        format="json",
    )

    assert response.status_code == 404


def test_job_alert_command_creates_single_matching_notification():
    user = create_user(email="job-alert-command@example.com")
    DriverZoneJobAlert.objects.create(
        user=user,
        name="Dostawy Warszawa",
        city="Warszawa",
        license_category="B",
        job_offer_type=DriverZoneJobOfferType.DELIVERY_DRIVER,
        job_work_mode=DriverZoneJobWorkMode.LOCAL,
        last_notified_at=timezone.now() - timedelta(days=1),
    )
    matching_post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Dostawca kat. B - Warszawa",
        city="Warszawa",
        license_category="B",
        job_offer_type=DriverZoneJobOfferType.DELIVERY_DRIVER,
        job_work_mode=DriverZoneJobWorkMode.LOCAL,
        published_at=timezone.now() - timedelta(hours=2),
        expires_at=timezone.now() + timedelta(days=20),
    )
    create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kierowca C+E - Poznań",
        city="Poznań",
        license_category="C+E",
        published_at=timezone.now() - timedelta(hours=1),
        expires_at=timezone.now() + timedelta(days=20),
    )

    call_command("notify_driver_zone_job_alerts")
    call_command("notify_driver_zone_job_alerts")

    notifications = UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.DRIVER_ZONE_JOB_ALERT,
    )
    assert notifications.count() == 1
    notification = notifications.get()
    assert matching_post.title in notification.message
    assert notification.action_url == (
        "/strefa-kierowcy/praca?miasto=Warszawa&kategoria=B"
        "&typPracy=DELIVERY_DRIVER&trybPracy=LOCAL"
    )


def test_inactive_job_alert_does_not_create_notification():
    user = create_user(email="job-alert-inactive@example.com")
    DriverZoneJobAlert.objects.create(
        user=user,
        name="Nieaktywny alert",
        city="Warszawa",
        is_active=False,
        last_notified_at=timezone.now() - timedelta(days=1),
    )
    create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Dostawca Warszawa",
        city="Warszawa",
        published_at=timezone.now() - timedelta(hours=2),
        expires_at=timezone.now() + timedelta(days=20),
    )

    call_command("notify_driver_zone_job_alerts")

    assert not UserNotification.objects.filter(user=user).exists()
