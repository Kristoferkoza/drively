from datetime import timedelta

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from apps.driver_zone.choices import DriverZonePostKind, DriverZonePostStatus
from apps.driver_zone.models import DriverZonePost

pytestmark = pytest.mark.django_db


def create_user(email="driver-zone@example.com"):
    return get_user_model().objects.create_user(
        email=email,
        password="StrongPass123!",
        first_name="Jan",
        last_name="Kierowca",
    )


def create_post(**overrides):
    defaults = {
        "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
        "status": DriverZonePostStatus.PUBLISHED,
        "title": "Jak przygotować się do pierwszej jazdy?",
        "excerpt": "Krótki poradnik dla kursanta przed pierwszą lekcją praktyczną.",
        "content": "Sprawdź dokumenty, zaplanuj trasę do szkoły i przygotuj pytania dla instruktora.",
        "author_name": "Adam Instruktor",
        "organization_name": "Instruktor niezależny",
        "published_at": timezone.now(),
    }
    defaults.update(overrides)
    return DriverZonePost.objects.create(**defaults)


def authenticated_client(user=None):
    client = APIClient()
    client.force_authenticate(user=user or create_user())
    return client


def test_user_can_read_published_driver_zone_post_detail():
    post = create_post()
    client = authenticated_client()

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 200
    assert response.data["uuid"] == str(post.uuid)
    assert response.data["title"] == post.title
    assert response.data["kind"] == DriverZonePostKind.EDUCATIONAL_MATERIAL
    assert response.data["authorName"] == "Adam Instruktor"


def test_driver_zone_post_detail_hides_unpublished_posts():
    post = create_post(status=DriverZonePostStatus.PENDING, published_at=None)
    client = authenticated_client()

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 404


def test_driver_zone_post_detail_hides_future_published_posts():
    post = create_post(published_at=timezone.now() + timedelta(days=1))
    client = authenticated_client()

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 404
