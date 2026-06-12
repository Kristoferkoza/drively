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


def test_driver_zone_post_list_filters_featured_only():
    featured_post = create_post(
        title="Polecany materiał do nauki manewrów",
        is_featured=True,
    )
    create_post(title="Zwykły materiał do nauki manewrów", is_featured=False)
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "featuredOnly": "true",
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(featured_post.uuid)
def test_driver_zone_post_list_filters_by_content_freshness_status():
    matching_post = create_post(
        title="Nieaktualna aktualność o formalnościach",
        kind=DriverZonePostKind.LEGAL_UPDATE,
        content_freshness_status=DriverZoneContentFreshnessStatus.OUTDATED,
        content_freshness_note="Zasady opisane we wpisie zostały zastąpione nowszym komunikatem.",
        content_last_reviewed_at=timezone.now() - timedelta(days=20),
    )
    create_post(
        title="Aktualny poradnik o formalnościach",
        kind=DriverZonePostKind.LEGAL_UPDATE,
        content_freshness_status=DriverZoneContentFreshnessStatus.CURRENT,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "contentFreshnessStatus": DriverZoneContentFreshnessStatus.OUTDATED,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(matching_post.uuid)
    assert response.data["items"][0]["contentFreshnessStatusLabel"] == "Nieaktualne"
    assert response.data["items"][0]["contentFreshnessNote"].startswith("Zasady")
    assert response.data["items"][0]["contentLastReviewedAt"] is not None
def test_driver_zone_post_filter_options_include_content_freshness_statuses():
    create_post(
        title="Materiał do ponownej weryfikacji",
        content_freshness_status=DriverZoneContentFreshnessStatus.NEEDS_REVIEW,
    )
    create_post(
        title="Aktualny materiał",
        content_freshness_status=DriverZoneContentFreshnessStatus.CURRENT,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/post-filters/",
        {"kind": DriverZonePostKind.EDUCATIONAL_MATERIAL},
    )

    assert response.status_code == 200
    assert response.data["contentFreshnessStatuses"] == [
        {"value": "CURRENT", "label": "Aktualne"},
        {"value": "NEEDS_REVIEW", "label": "Wymaga weryfikacji"},
    ]
