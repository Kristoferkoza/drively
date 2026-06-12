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


def test_driver_zone_legal_update_detail_includes_editorial_metadata():
    effective_from = timezone.now().date() + timedelta(days=5)
    last_verified_at = timezone.now()
    post = create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title="Zmiana w organizacji egzaminów praktycznych",
        legal_scope=DriverZoneLegalUpdateScope.LOCAL,
        legal_impact_level=DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
        effective_from=effective_from,
        summary_for_learners="Sprawdź termin egzaminu i wymagane dokumenty.",
        summary_for_schools="Przypomnij kursantom o zmianie przed egzaminem.",
        summary_for_instructors="Omów zmianę podczas ostatniej jazdy.",
        summary_for_professional_drivers="Zmiana nie wpływa na kierowców zawodowych.",
        last_verified_at=last_verified_at,
        checked_by_name="Redakcja Drively",
        checked_by_role="Zespół redakcyjny",
    )
    client = authenticated_client()

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 200
    assert response.data["legalScope"] == DriverZoneLegalUpdateScope.LOCAL
    assert response.data["legalScopeLabel"] == "Lokalna"
    assert (
        response.data["legalImpactLevel"]
        == DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS
    )
    assert response.data["legalImpactLevelLabel"] == "Ważna dla kursantów"
    assert response.data["effectiveFrom"] == effective_from.isoformat()
    assert response.data["summaryForLearners"].startswith("Sprawdź termin")
    assert response.data["summaryForSchools"].startswith("Przypomnij")
    assert response.data["summaryForInstructors"].startswith("Omów")
    assert response.data["summaryForProfessionalDrivers"].startswith("Zmiana")
    assert response.data["lastVerifiedAt"] is not None
    assert response.data["checkedByName"] == "Redakcja Drively"
    assert response.data["checkedByRole"] == "Zespół redakcyjny"
    assert response.data["updatedAt"] is not None
def test_driver_zone_legal_update_list_filters_by_scope_and_impact():
    matching_post = create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title="Lokalna zmiana dla kursantów w WORD",
        legal_scope=DriverZoneLegalUpdateScope.LOCAL,
        legal_impact_level=DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
        city="Warszawa",
    )
    create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title="Krajowa informacja redakcyjna",
        legal_scope=DriverZoneLegalUpdateScope.NATIONAL,
        legal_impact_level=DriverZoneLegalImpactLevel.INFORMATIONAL,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "legalScope": DriverZoneLegalUpdateScope.LOCAL,
            "legalImpactLevel": DriverZoneLegalImpactLevel.IMPORTANT_FOR_LEARNERS,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(matching_post.uuid)
def test_driver_zone_legal_update_list_filters_active_alerts():
    matching_post = create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title="Pilny alert o dokumentach przed egzaminem",
        is_legal_alert=True,
        legal_alert_title="Sprawdź dokumenty przed egzaminem",
        legal_alert_summary="Brak dokumentu może oznaczać zmianę terminu.",
        legal_alert_expires_at=timezone.now() + timedelta(days=3),
    )
    create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title="Zwykła aktualność bez alertu",
        is_legal_alert=False,
    )
    create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title="Wygaszony alert prawny",
        is_legal_alert=True,
        legal_alert_expires_at=timezone.now() - timedelta(days=1),
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.LEGAL_UPDATE,
            "legalAlertOnly": "true",
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(matching_post.uuid)
    assert response.data["items"][0]["isLegalAlert"] is True
    assert (
        response.data["items"][0]["legalAlertTitle"]
        == "Sprawdź dokumenty przed egzaminem"
    )
    assert response.data["items"][0]["legalAlertSummary"].startswith(
        "Brak dokumentu"
    )
    assert response.data["items"][0]["legalAlertExpiresAt"] is not None
def test_driver_zone_legal_update_filter_options_include_scope_and_impact():
    create_post(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        title="Lokalny komunikat dla instruktorów",
        legal_scope=DriverZoneLegalUpdateScope.LOCAL,
        legal_impact_level=DriverZoneLegalImpactLevel.IMPORTANT_FOR_INSTRUCTORS,
    )
    create_post(
        title="Materiał spoza aktualności",
        legal_scope=DriverZoneLegalUpdateScope.NATIONAL,
        legal_impact_level=DriverZoneLegalImpactLevel.INFORMATIONAL,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/post-filters/",
        {"kind": DriverZonePostKind.LEGAL_UPDATE},
    )

    assert response.status_code == 200
    assert response.data["legalScopes"] == [
        {"value": "LOCAL", "label": "Lokalna"}
    ]
    assert response.data["legalImpactLevels"] == [
        {
            "value": "IMPORTANT_FOR_INSTRUCTORS",
            "label": "Ważna dla instruktorów",
        }
    ]
