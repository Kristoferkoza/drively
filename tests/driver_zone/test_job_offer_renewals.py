from datetime import timedelta

import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.driver_zone.choices import DriverZonePostKind, DriverZonePostStatus
from apps.driver_zone.constants import DRIVER_ZONE_JOB_OFFER_RENEWAL_DAYS
from apps.driver_zone.models import DriverZonePostStatusHistory
from apps.users.models import UserNotification, UserNotificationType
from tests.driver_zone.helpers import authenticated_client, create_post, create_user

pytestmark = pytest.mark.django_db


def test_author_can_renew_published_job_offer():
    author = create_user(email="job-renew-author@example.com")
    old_expires_at = timezone.now() + timedelta(days=5)
    post = create_post(
        author=author,
        kind=DriverZonePostKind.JOB_OFFER,
        status=DriverZonePostStatus.PUBLISHED,
        title="Oferta pracy do odnowienia",
        expires_at=old_expires_at,
        job_offer_expiry_notified_at=timezone.now(),
    )
    client = authenticated_client(author)

    response = client.post(f"/api/v1/driver-zone/posts/{post.uuid}/renew-job-offer/")

    assert response.status_code == 204
    post.refresh_from_db()
    assert (
        post.expires_at.date()
        == (old_expires_at + timedelta(days=DRIVER_ZONE_JOB_OFFER_RENEWAL_DAYS)).date()
    )
    assert post.job_offer_expiry_notified_at is None
    assert DriverZonePostStatusHistory.objects.filter(
        post=post,
        actor=author,
        old_status=DriverZonePostStatus.PUBLISHED,
        new_status=DriverZonePostStatus.PUBLISHED,
        note__icontains="Odnowiono ofertę pracy",
    ).exists()


def test_user_cannot_renew_someone_elses_job_offer():
    author = create_user(email="job-renew-owner@example.com")
    other_user = create_user(email="job-renew-other@example.com")
    post = create_post(
        author=author,
        kind=DriverZonePostKind.JOB_OFFER,
        status=DriverZonePostStatus.PUBLISHED,
        title="Cudza oferta pracy",
        expires_at=timezone.now() + timedelta(days=5),
    )
    client = authenticated_client(other_user)

    response = client.post(f"/api/v1/driver-zone/posts/{post.uuid}/renew-job-offer/")

    assert response.status_code == 403


def test_user_cannot_renew_unpublished_job_offer():
    author = create_user(email="job-renew-pending@example.com")
    post = create_post(
        author=author,
        kind=DriverZonePostKind.JOB_OFFER,
        status=DriverZonePostStatus.PENDING,
        title="Oferta pracy przed publikacją",
        published_at=None,
        expires_at=None,
    )
    client = authenticated_client(author)

    response = client.post(f"/api/v1/driver-zone/posts/{post.uuid}/renew-job-offer/")

    assert response.status_code == 400
    assert "opublikowaną ofertę pracy" in response.data["nonFieldErrors"][0]


def test_expiring_job_offer_command_creates_single_author_reminder():
    author = create_user(email="job-expiring-author@example.com")
    post = create_post(
        author=author,
        kind=DriverZonePostKind.JOB_OFFER,
        status=DriverZonePostStatus.PUBLISHED,
        title="Oferta pracy wygasająca w tym tygodniu",
        expires_at=timezone.now() + timedelta(days=3),
        job_offer_expiry_notified_at=None,
    )
    create_post(
        author=author,
        kind=DriverZonePostKind.JOB_OFFER,
        status=DriverZonePostStatus.PUBLISHED,
        title="Oferta pracy wygasająca później",
        expires_at=timezone.now() + timedelta(days=20),
        job_offer_expiry_notified_at=None,
    )

    call_command("notify_expiring_driver_zone_job_offers")
    call_command("notify_expiring_driver_zone_job_offers")

    notifications = UserNotification.objects.filter(
        user=author,
        type=UserNotificationType.DEADLINE_REMINDER,
    )
    assert notifications.count() == 1
    notification = notifications.get()
    assert notification.action_url == "/strefa-kierowcy/moje-zgloszenia"
    assert "wkrótce wygaśnie" in notification.title
    assert post.title in notification.message
    post.refresh_from_db()
    assert post.job_offer_expiry_notified_at is not None
