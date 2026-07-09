from datetime import timedelta

import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneCourseStage,
    DriverZoneJobOfferType,
    DriverZoneLearningCategory,
    DriverZonePostKind,
    DriverZonePreferenceTopic,
)
from apps.driver_zone.models import DriverZoneUserPreference
from apps.users.models import UserNotification, UserNotificationType
from tests.driver_zone.helpers import create_post, create_user

pytestmark = pytest.mark.django_db


def test_weekly_digest_command_creates_single_personalized_notification():
    user = create_user(email="weekly-digest@example.com")
    DriverZoneUserPreference.objects.create(
        user=user,
        city="Warszawa",
        course_stage=DriverZoneCourseStage.BEFORE_STATE_EXAM,
        license_categories=["B"],
        topics=[
            DriverZonePreferenceTopic.EDUCATIONAL_MATERIALS,
            DriverZonePreferenceTopic.LEGAL_UPDATES,
            DriverZonePreferenceTopic.JOB_OFFERS,
        ],
        learning_categories=[DriverZoneLearningCategory.PARKING],
        job_offer_types=[DriverZoneJobOfferType.DELIVERY_DRIVER],
    )
    matching_material = create_post(
        title="Parkowanie równoległe przed egzaminem",
        learning_category=DriverZoneLearningCategory.PARKING,
        course_stage=DriverZoneCourseStage.BEFORE_STATE_EXAM,
        published_at=timezone.now() - timedelta(days=2),
    )
    matching_job = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Dostawca kat. B w Warszawie",
        city="Warszawa",
        license_category="B",
        job_offer_type=DriverZoneJobOfferType.DELIVERY_DRIVER,
        published_at=timezone.now() - timedelta(days=1),
        expires_at=timezone.now() + timedelta(days=20),
    )
    matching_legal_update = create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title="Komunikat WORD Warszawa dla kat. B",
        city="Warszawa",
        license_category="B",
        is_legal_alert=True,
        published_at=timezone.now() - timedelta(hours=12),
    )
    create_post(
        title="Stary materiał spoza digestu",
        published_at=timezone.now() - timedelta(days=10),
    )
    create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kierowca C+E w Poznaniu",
        city="Poznań",
        license_category="C+E",
        published_at=timezone.now() - timedelta(days=1),
        expires_at=timezone.now() + timedelta(days=20),
    )

    call_command("notify_driver_zone_weekly_digest")
    call_command("notify_driver_zone_weekly_digest")

    notifications = UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.DRIVER_ZONE_WEEKLY_DIGEST,
    )
    assert notifications.count() == 1
    notification = notifications.get()
    assert notification.priority == "low"
    assert notification.status == "info"
    assert notification.action_url == "/strefa-kierowcy/dla-mnie"
    assert matching_material.title in notification.message
    assert matching_job.title in notification.message
    assert matching_legal_update.title in notification.message
    assert "Kierowca C+E w Poznaniu" not in notification.message


def test_weekly_digest_respects_recommendation_opt_out():
    user = create_user(email="weekly-digest-opt-out@example.com")
    DriverZoneUserPreference.objects.create(
        user=user,
        topics=[DriverZonePreferenceTopic.EDUCATIONAL_MATERIALS],
        notify_about_recommendations=False,
    )
    create_post(
        title="Nowy materiał dla wyłączonych powiadomień",
        published_at=timezone.now() - timedelta(days=1),
    )

    call_command("notify_driver_zone_weekly_digest")

    assert not UserNotification.objects.filter(user=user).exists()


def test_weekly_digest_skips_user_without_matching_content():
    user = create_user(email="weekly-digest-empty@example.com")
    DriverZoneUserPreference.objects.create(
        user=user,
        city="Gdańsk",
        license_categories=["D"],
        topics=[DriverZonePreferenceTopic.JOB_OFFERS],
        job_offer_types=[DriverZoneJobOfferType.BUS_DRIVER],
    )
    create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Oferta kat. B w Warszawie",
        city="Warszawa",
        license_category="B",
        job_offer_type=DriverZoneJobOfferType.DELIVERY_DRIVER,
        published_at=timezone.now() - timedelta(days=1),
        expires_at=timezone.now() + timedelta(days=20),
    )

    call_command("notify_driver_zone_weekly_digest")

    assert not UserNotification.objects.filter(user=user).exists()
