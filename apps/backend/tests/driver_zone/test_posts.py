from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.common.brand import BRAND_NAME
from apps.driver_zone.choices import (
    DriverZoneContentFreshnessStatus,
    DriverZoneCourseStage,
    DriverZoneLearningCategory,
    DriverZoneMaterialType,
    DriverZonePostKind,
    DriverZonePostStatus,
)
from tests.driver_zone.helpers import (
    authenticated_client,
    create_post,
    create_tag,
)
from tests.helpers.users import create_user

pytestmark = pytest.mark.django_db


def test_an_author_without_a_name_is_shown_as_the_team_and_never_by_email():
    author = create_user(email="bez-nazwiska@example.com", first_name="", last_name="")
    post = create_post(author=author, author_name="")

    response = APIClient().get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 200
    assert response.data["authorName"] == f"Zespół {BRAND_NAME}"
    assert author.email not in response.content.decode()


def test_user_can_read_published_driver_zone_post_detail():
    tag = create_tag(slug="manewry", label="Manewry")
    post = create_post(tags=[tag])
    client = authenticated_client()

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 200
    assert response.data["uuid"] == str(post.uuid)
    assert response.data["title"] == post.title
    assert response.data["kind"] == DriverZonePostKind.EDUCATIONAL_MATERIAL
    assert response.data["authorName"] == "Adam Instruktor"
    assert response.data["licenseCategory"] == "B"
    assert response.data["materialType"] == DriverZoneMaterialType.ARTICLE
    assert response.data["materialTypeLabel"] == "Artykuł"
    assert response.data["learningCategory"] == DriverZoneLearningCategory.PRACTICAL_EXAM
    assert response.data["courseStage"] == DriverZoneCourseStage.BEFORE_STATE_EXAM
    assert response.data["authorPublishedMaterialsCount"] == 1
    assert response.data["contentFreshnessStatus"] == DriverZoneContentFreshnessStatus.CURRENT
    assert response.data["contentFreshnessStatusLabel"] == "Aktualne"
    assert response.data["contentFreshnessNote"] == ""
    assert response.data["contentLastReviewedAt"] is None
    assert response.data["isFeatured"] is False
    assert response.data["tags"] == [{"value": "manewry", "label": "Manewry"}]


def test_driver_zone_post_detail_increments_view_count():
    post = create_post(view_count=7)
    client = authenticated_client()

    first_response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")
    second_response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    post.refresh_from_db()
    assert first_response.status_code == 200
    assert first_response.data["viewCount"] == 8
    assert second_response.status_code == 200
    assert second_response.data["viewCount"] == 9
    assert post.view_count == 9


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
