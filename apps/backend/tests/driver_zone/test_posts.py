from datetime import timedelta

import pytest
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneContentFreshnessStatus,
    DriverZoneCourseStage,
    DriverZoneLearningCategory,
    DriverZoneMaterialPriceType,
    DriverZoneMaterialType,
    DriverZonePostKind,
    DriverZonePostStatus,
)
from tests.driver_zone.helpers import (
    authenticated_client,
    create_post,
    create_tag,
)

pytestmark = pytest.mark.django_db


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
    assert response.data["priceType"] == DriverZoneMaterialPriceType.FREE
    assert response.data["priceCurrency"] == "PLN"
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


def test_driver_zone_post_cta_redirect_increments_click_count():
    post = create_post(
        external_url="https://example.com/material/o-parkowaniu",
        cta_click_count=3,
    )
    client = authenticated_client()

    response = client.get(
        f"/api/v1/driver-zone/posts/{post.uuid}/cta-redirect/",
        {"target": "external"},
    )

    post.refresh_from_db()
    assert response.status_code == 302
    assert response["Location"] == "https://example.com/material/o-parkowaniu"
    assert post.cta_click_count == 4


def test_driver_zone_post_cta_redirect_requires_available_target_url():
    post = create_post()
    client = authenticated_client()

    response = client.get(
        f"/api/v1/driver-zone/posts/{post.uuid}/cta-redirect/",
        {"target": "source"},
    )

    post.refresh_from_db()
    assert response.status_code == 404
    assert post.cta_click_count == 0


def test_driver_zone_post_cta_redirect_rejects_non_http_scheme():
    post = create_post(
        external_url="javascript:alert(document.cookie)",
    )
    client = authenticated_client()

    response = client.get(
        f"/api/v1/driver-zone/posts/{post.uuid}/cta-redirect/",
        {"target": "external"},
    )

    post.refresh_from_db()
    assert response.status_code == 404
    assert post.cta_click_count == 0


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


def test_driver_zone_post_list_hides_expired_job_offers():
    active_post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Aktywna oferta pracy dla kierowcy kat. B",
        expires_at=timezone.now() + timedelta(days=3),
    )
    expired_post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Wygasła oferta pracy dla kierowcy kat. B",
        expires_at=timezone.now() - timedelta(days=1),
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {"kind": DriverZonePostKind.JOB_OFFER},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(active_post.uuid)
    assert response.data["items"][0]["expiresAt"] is not None
    assert expired_post.title not in {item["title"] for item in response.data["items"]}


def test_driver_zone_post_detail_hides_expired_job_offer():
    post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        expires_at=timezone.now() - timedelta(days=1),
    )
    client = authenticated_client()

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 404


def test_job_offer_publish_sets_default_expiration_date():
    post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        expires_at=None,
    )
    published_at = timezone.now()

    post.publish(published_at=published_at)

    assert post.status == DriverZonePostStatus.PUBLISHED
    assert post.published_at == published_at
    assert post.expires_at == published_at + timedelta(days=30)
