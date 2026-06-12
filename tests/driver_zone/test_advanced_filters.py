from datetime import timedelta

import pytest
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneAuthorVerificationStatus,
    DriverZoneDateRange,
    DriverZoneLegalImpactLevel,
    DriverZoneLegalUpdateScope,
    DriverZonePostKind,
)
from tests.driver_zone.helpers import authenticated_client, create_post

pytestmark = pytest.mark.django_db


def test_driver_zone_material_list_filters_by_author_verification_status():
    matching_post = create_post(
        title="Materiał od zweryfikowanego instruktora",
        author_name="Adam Instruktor",
        author_verification_status=(
            DriverZoneAuthorVerificationStatus.VERIFIED_INSTRUCTOR
        ),
    )
    create_post(
        title="Materiał od partnera Drively",
        author_name="Partner Drively",
        author_verification_status=(
            DriverZoneAuthorVerificationStatus.DRIVELY_PARTNER
        ),
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "authorVerificationStatus": (
                DriverZoneAuthorVerificationStatus.VERIFIED_INSTRUCTOR
            ),
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(matching_post.uuid)
    assert response.data["items"][0]["authorVerificationStatusLabel"] == (
        "Zweryfikowany instruktor"
    )


def test_driver_zone_post_filter_options_include_author_verification_statuses():
    create_post(
        title="Materiał instruktora z weryfikacją",
        author_verification_status=(
            DriverZoneAuthorVerificationStatus.VERIFIED_INSTRUCTOR
        ),
    )
    create_post(
        title="Materiał szkoły z weryfikacją",
        author_verification_status=(
            DriverZoneAuthorVerificationStatus.VERIFIED_SCHOOL
        ),
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/post-filters/",
        {"kind": DriverZonePostKind.EDUCATIONAL_MATERIAL},
    )

    assert response.status_code == 200
    assert response.data["authorVerificationStatuses"] == [
        {"value": "VERIFIED_INSTRUCTOR", "label": "Zweryfikowany instruktor"},
        {"value": "VERIFIED_SCHOOL", "label": "Zweryfikowana szkoła"},
    ]


def test_driver_zone_legal_update_list_filters_by_published_at_range():
    recent_post = create_legal_update(
        title="Nowa aktualność prawna dla kursantów",
        published_at=timezone.now() - timedelta(days=5),
    )
    create_legal_update(
        title="Starsza aktualność prawna dla kursantów",
        published_at=timezone.now() - timedelta(days=40),
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "publishedAtRange": DriverZoneDateRange.LAST_30_DAYS,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(recent_post.uuid)


def test_driver_zone_legal_update_list_filters_by_effective_from_range():
    future_post = create_legal_update(
        title="Zmiana zacznie obowiązywać wkrótce",
        effective_from=timezone.localdate() + timedelta(days=10),
    )
    create_legal_update(
        title="Zmiana obowiązuje od dawna",
        effective_from=timezone.localdate() - timedelta(days=120),
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "effectiveFromRange": DriverZoneDateRange.NEXT_30_DAYS,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(future_post.uuid)


def test_driver_zone_legal_update_list_filters_by_last_verified_at_range():
    verified_post = create_legal_update(
        title="Ostatnio sprawdzona aktualność prawna",
        last_verified_at=timezone.now() - timedelta(days=20),
    )
    create_legal_update(
        title="Dawno niesprawdzona aktualność prawna",
        last_verified_at=timezone.now() - timedelta(days=140),
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "lastVerifiedAtRange": DriverZoneDateRange.LAST_30_DAYS,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(verified_post.uuid)


def test_driver_zone_post_filter_options_include_legal_date_ranges():
    create_legal_update(
        title="Aktualność z bieżącego miesiąca",
        published_at=timezone.now() - timedelta(days=10),
        effective_from=timezone.localdate() + timedelta(days=10),
        last_verified_at=timezone.now() - timedelta(days=20),
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/post-filters/",
        {"kind": DriverZonePostKind.LEGAL_UPDATE},
    )

    assert response.status_code == 200
    assert {item["value"] for item in response.data["publishedAtRanges"]} >= {
        "LAST_30_DAYS"
    }
    assert {item["value"] for item in response.data["effectiveFromRanges"]} >= {
        "NEXT_30_DAYS"
    }
    assert {item["value"] for item in response.data["lastVerifiedAtRanges"]} >= {
        "LAST_30_DAYS"
    }


def create_legal_update(**overrides):
    defaults = {
        "kind": DriverZonePostKind.LEGAL_UPDATE,
        "title": "Aktualność prawna dla kursantów",
        "excerpt": "Krótki opis zmiany prawnej ważnej dla kursantów.",
        "content": "Opis zmiany prawnej i jej wpływu na przygotowanie do egzaminu.",
        "legal_scope": DriverZoneLegalUpdateScope.NATIONAL,
        "legal_impact_level": DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
        "effective_from": timezone.localdate(),
        "last_verified_at": timezone.now(),
        "checked_by_name": "Redakcja Drively",
        "checked_by_role": "Redaktor prawny",
    }
    defaults.update(overrides)
    return create_post(**defaults)
