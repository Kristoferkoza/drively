from datetime import timedelta

import pytest
from django.utils import timezone

from apps.driver_zone.choices import DriverZonePostKind
from apps.driver_zone.models import DriverZoneSavedJobOffer
from tests.driver_zone.helpers import (
    authenticated_client,
    create_post,
    create_user,
)


pytestmark = pytest.mark.django_db


def test_driver_zone_job_offer_list_marks_saved_posts_for_current_user():
    user = create_user(email="saved-list@example.com")
    saved_post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kierowca kat. B - zapisana oferta",
    )
    other_post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kierowca kat. B - niezapisana oferta",
    )
    DriverZoneSavedJobOffer.objects.create(user=user, post=saved_post)
    client = authenticated_client(user)

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {"kind": DriverZonePostKind.JOB_OFFER},
    )

    assert response.status_code == 200
    saved_flags = {item["uuid"]: item["isSaved"] for item in response.data["items"]}
    assert saved_flags[str(saved_post.uuid)] is True
    assert saved_flags[str(other_post.uuid)] is False

def test_driver_zone_job_offer_detail_marks_saved_post_for_current_user():
    user = create_user(email="saved-detail@example.com")
    post = create_post(kind=DriverZonePostKind.JOB_OFFER)
    DriverZoneSavedJobOffer.objects.create(user=user, post=post)
    client = authenticated_client(user)

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 200
    assert response.data["isSaved"] is True

def test_user_can_save_job_offer_for_later():
    user = create_user(email="save-job@example.com")
    post = create_post(kind=DriverZonePostKind.JOB_OFFER)
    client = authenticated_client(user)

    response = client.post(f"/api/v1/driver-zone/posts/{post.uuid}/saved-job-offer/")
    duplicate_response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/saved-job-offer/"
    )

    assert response.status_code == 200
    assert response.data["isSaved"] is True
    assert duplicate_response.status_code == 200
    assert DriverZoneSavedJobOffer.objects.filter(user=user, post=post).count() == 1

def test_user_can_list_saved_job_offers():
    user = create_user(email="saved-page@example.com")
    saved_post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kurier miejski - zapisana oferta",
    )
    expired_post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kurier miejski - wygasła oferta",
        expires_at=timezone.now() - timedelta(days=1),
    )
    DriverZoneSavedJobOffer.objects.create(user=user, post=saved_post)
    DriverZoneSavedJobOffer.objects.create(user=user, post=expired_post)
    client = authenticated_client(user)

    response = client.get("/api/v1/driver-zone/saved-job-offers/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(saved_post.uuid)
    assert response.data["items"][0]["isSaved"] is True

def test_user_can_remove_saved_job_offer():
    user = create_user(email="remove-saved-job@example.com")
    post = create_post(kind=DriverZonePostKind.JOB_OFFER)
    DriverZoneSavedJobOffer.objects.create(user=user, post=post)
    client = authenticated_client(user)

    response = client.delete(f"/api/v1/driver-zone/posts/{post.uuid}/saved-job-offer/")

    assert response.status_code == 204
    assert DriverZoneSavedJobOffer.objects.filter(user=user, post=post).count() == 0

def test_user_cannot_save_non_job_offer_post():
    post = create_post(kind=DriverZonePostKind.EDUCATIONAL_MATERIAL)
    client = authenticated_client()

    response = client.post(f"/api/v1/driver-zone/posts/{post.uuid}/saved-job-offer/")

    assert response.status_code == 404
    assert DriverZoneSavedJobOffer.objects.count() == 0

def test_user_cannot_save_expired_job_offer():
    post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        expires_at=timezone.now() - timedelta(days=1),
    )
    client = authenticated_client()

    response = client.post(f"/api/v1/driver-zone/posts/{post.uuid}/saved-job-offer/")

    assert response.status_code == 404
    assert DriverZoneSavedJobOffer.objects.count() == 0
