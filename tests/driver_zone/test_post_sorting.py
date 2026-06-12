from datetime import timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneContentFreshnessStatus,
    DriverZoneCourseStage,
    DriverZoneEmployerVerificationStatus,
    DriverZoneJobContractType,
    DriverZoneJobExperienceLevel,
    DriverZoneJobOfferType,
    DriverZoneJobSalaryRange,
    DriverZoneJobWorkMode,
    DriverZoneLearningCategory,
    DriverZoneLegalImpactLevel,
    DriverZoneLegalUpdateScope,
    DriverZoneMaterialDifficultyLevel,
    DriverZoneMaterialDurationRange,
    DriverZoneMaterialPriceType,
    DriverZoneMaterialType,
    DriverZonePostKind,
    DriverZonePostSort,
)
from tests.driver_zone.helpers import (
    authenticated_client,
    create_post,
    create_tag,
)

pytestmark = pytest.mark.django_db


def test_driver_zone_post_list_sorts_by_newest_by_default():
    older_post = create_post(
        title="Starszy wysoko oceniony materiał",
        published_at=timezone.now() - timedelta(days=2),
        rating_average=Decimal("5.00"),
        rating_count=3,
    )
    newer_post = create_post(
        title="Nowszy materiał edukacyjny",
        published_at=timezone.now() - timedelta(days=1),
        rating_average=Decimal("2.00"),
        rating_count=1,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {"kind": DriverZonePostKind.EDUCATIONAL_MATERIAL},
    )

    assert response.status_code == 200
    assert [item["uuid"] for item in response.data["items"]] == [
        str(newer_post.uuid),
        str(older_post.uuid),
    ]
def test_driver_zone_post_list_sorts_featured_posts_first():
    newest_regular_post = create_post(
        title="Najnowsza zwykła aktualność",
        kind=DriverZonePostKind.LEGAL_UPDATE,
        published_at=timezone.now(),
        is_featured=False,
    )
    older_featured_post = create_post(
        title="Polecana starsza aktualność",
        kind=DriverZonePostKind.LEGAL_UPDATE,
        published_at=timezone.now() - timedelta(days=2),
        is_featured=True,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "sort": DriverZonePostSort.FEATURED,
        },
    )

    assert response.status_code == 200
    assert [item["uuid"] for item in response.data["items"]] == [
        str(older_featured_post.uuid),
        str(newest_regular_post.uuid),
    ]
    assert response.data["items"][0]["isFeatured"] is True
def test_driver_zone_post_list_sorts_by_popularity():
    least_popular_post = create_post(
        title="Najmniej popularny poradnik",
        published_at=timezone.now(),
        view_count=12,
        cta_click_count=8,
    )
    most_popular_post = create_post(
        title="Najpopularniejszy poradnik",
        published_at=timezone.now() - timedelta(days=1),
        view_count=80,
        cta_click_count=2,
    )
    middle_popular_post = create_post(
        title="Średnio popularny poradnik",
        published_at=timezone.now() - timedelta(days=2),
        view_count=40,
        cta_click_count=12,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "sort": DriverZonePostSort.POPULAR,
        },
    )

    assert response.status_code == 200
    assert [item["uuid"] for item in response.data["items"]] == [
        str(most_popular_post.uuid),
        str(middle_popular_post.uuid),
        str(least_popular_post.uuid),
    ]
    assert response.data["items"][0]["viewCount"] == 80
    assert response.data["items"][0]["ctaClickCount"] == 2
