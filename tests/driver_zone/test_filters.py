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


def test_driver_zone_post_list_filters_by_search_license_category_city_and_tag():
    exam_tag = create_tag(slug="egzamin", label="Egzamin")
    job_tag = create_tag(slug="praca", label="Praca")
    matching_post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kierowca kat. B do dostaw miejskich",
        city="Warszawa",
        license_category="B",
        employer_verification_status=DriverZoneEmployerVerificationStatus.DRIVELY_PARTNER,
        job_offer_type=DriverZoneJobOfferType.DELIVERY_DRIVER,
        job_contract_type=DriverZoneJobContractType.EMPLOYMENT_CONTRACT,
        job_work_mode=DriverZoneJobWorkMode.LOCAL,
        job_experience_level=DriverZoneJobExperienceLevel.NO_EXPERIENCE,
        job_salary_min=5500,
        job_salary_max=7000,
        tags=[job_tag],
    )
    create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kierowca C+E w transporcie międzynarodowym",
        city="Poznań",
        license_category="C+E",
        job_offer_type=DriverZoneJobOfferType.DRIVER_CATEGORY_CE,
        job_work_mode=DriverZoneJobWorkMode.INTERNATIONAL,
        job_experience_level=DriverZoneJobExperienceLevel.PROFESSIONAL_EXPERIENCE,
        job_salary_min=11000,
        job_salary_max=15000,
        tags=[job_tag],
    )
    create_post(
        title="Jak przygotować się do egzaminu praktycznego",
        license_category="B",
        tags=[exam_tag],
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.JOB_OFFER,
            "search": "dostaw",
            "licenseCategory": "B",
            "city": "Warszawa",
            "tag": "praca",
            "employerVerificationStatus": DriverZoneEmployerVerificationStatus.DRIVELY_PARTNER,
            "jobOfferType": DriverZoneJobOfferType.DELIVERY_DRIVER,
            "jobContractType": DriverZoneJobContractType.EMPLOYMENT_CONTRACT,
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
            "jobExperienceLevel": DriverZoneJobExperienceLevel.NO_EXPERIENCE,
            "jobSalaryRange": DriverZoneJobSalaryRange.FROM_6000_TO_9000,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(matching_post.uuid)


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


def test_driver_zone_material_list_filters_by_material_metadata():
    matching_post = create_post(
        title="Płatne wideo o parkowaniu przed egzaminem",
        material_type=DriverZoneMaterialType.VIDEO,
        learning_category=DriverZoneLearningCategory.PARKING,
        course_stage=DriverZoneCourseStage.BEFORE_STATE_EXAM,
        price_type=DriverZoneMaterialPriceType.PAID,
        price_amount=Decimal("39.00"),
        material_difficulty_level=DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
        estimated_learning_minutes=45,
        learning_goal="Kursant wie, jak zaplanować jazdę miejską po materiale.",
    )
    create_post(
        title="Darmowa checklista przed pierwszą jazdą",
        material_type=DriverZoneMaterialType.CHECKLIST,
        learning_category=DriverZoneLearningCategory.CITY_DRIVING,
        course_stage=DriverZoneCourseStage.FIRST_DRIVES,
        price_type=DriverZoneMaterialPriceType.FREE,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "materialType": DriverZoneMaterialType.VIDEO,
            "learningCategory": DriverZoneLearningCategory.PARKING,
            "courseStage": DriverZoneCourseStage.BEFORE_STATE_EXAM,
            "priceType": DriverZoneMaterialPriceType.PAID,
            "materialDifficultyLevel": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(matching_post.uuid)
    assert response.data["items"][0]["priceAmount"] == Decimal("39.00")


def test_driver_zone_material_list_filters_by_quality_metadata():
    matching_post = create_post(
        title="Średni materiał o parkowaniu",
        material_difficulty_level=DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
        estimated_learning_minutes=35,
        learning_goal="Kursant potrafi przećwiczyć parkowanie według checklisty.",
        recommended_after_problem="Błędy przy parkowaniu równoległym.",
    )
    create_post(
        title="Krótka checklista dla początkujących",
        material_difficulty_level=DriverZoneMaterialDifficultyLevel.BASIC,
        estimated_learning_minutes=12,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "materialDifficultyLevel": DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
            "materialDurationRange": DriverZoneMaterialDurationRange.FROM_30_TO_60,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(matching_post.uuid)
    assert response.data["items"][0]["materialDifficultyLevelLabel"] == "Średniozaawansowany"
    assert response.data["items"][0]["materialDurationRangeLabel"] == "30-60 min"
    assert response.data["items"][0]["learningGoal"].startswith("Kursant potrafi")


def test_driver_zone_material_filter_options_include_quality_metadata():
    create_post(
        title="Krótki materiał podstawowy",
        material_difficulty_level=DriverZoneMaterialDifficultyLevel.BASIC,
        estimated_learning_minutes=12,
    )
    create_post(
        title="Dłuższy materiał średni",
        material_difficulty_level=DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
        estimated_learning_minutes=45,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/post-filters/",
        {"kind": DriverZonePostKind.EDUCATIONAL_MATERIAL},
    )

    assert response.status_code == 200
    assert response.data["materialDifficultyLevels"] == [
        {"value": "BASIC", "label": "Podstawowy"},
        {"value": "INTERMEDIATE", "label": "Średniozaawansowany"},
    ]
    assert response.data["materialDurationRanges"] == [
        {"value": "UP_TO_15", "label": "do 15 min"},
        {"value": "FROM_30_TO_60", "label": "30-60 min"},
    ]


def test_driver_zone_material_list_sorts_by_highest_rated():
    unrated_post = create_post(
        title="Najnowszy materiał bez ocen",
        published_at=timezone.now(),
        rating_average=Decimal("0.00"),
        rating_count=0,
    )
    lower_rated_post = create_post(
        title="Materiał oceniony na cztery gwiazdki",
        published_at=timezone.now() - timedelta(days=1),
        rating_average=Decimal("4.00"),
        rating_count=8,
    )
    highest_rated_post = create_post(
        title="Najwyżej oceniony materiał",
        published_at=timezone.now() - timedelta(days=2),
        rating_average=Decimal("5.00"),
        rating_count=2,
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
            "sort": DriverZonePostSort.HIGHEST_RATED,
        },
    )

    assert response.status_code == 200
    assert [item["uuid"] for item in response.data["items"]] == [
        str(highest_rated_post.uuid),
        str(lower_rated_post.uuid),
        str(unrated_post.uuid),
    ]


def test_driver_zone_post_filters_are_scoped_to_kind():
    material_tag = create_tag(slug="manewry", label="Manewry")
    job_tag = create_tag(slug="praca", label="Praca")
    create_post(tags=[material_tag], license_category="B")
    create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kierowca kat. C w firmie transportowej",
        city="Gdańsk",
        license_category="C",
        employer_verification_status=DriverZoneEmployerVerificationStatus.VERIFIED_COMPANY,
        job_offer_type=DriverZoneJobOfferType.DRIVER_CATEGORY_C,
        job_contract_type=DriverZoneJobContractType.B2B,
        job_work_mode=DriverZoneJobWorkMode.NATIONAL,
        job_experience_level=DriverZoneJobExperienceLevel.EXPERIENCE_REQUIRED,
        job_salary_min=7500,
        job_salary_max=9500,
        tags=[job_tag],
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/post-filters/",
        {"kind": DriverZonePostKind.JOB_OFFER},
    )

    assert response.status_code == 200
    assert response.data == {
        "licenseCategories": [{"value": "C", "label": "C"}],
        "cities": [{"value": "Gdańsk", "label": "Gdańsk"}],
        "materialTypes": [],
        "learningCategories": [],
        "courseStages": [],
        "priceTypes": [],
        "materialDifficultyLevels": [],
        "materialDurationRanges": [],
        "legalScopes": [],
        "legalImpactLevels": [],
        "contentFreshnessStatuses": [{"value": "CURRENT", "label": "Aktualne"}],
        "employerVerificationStatuses": [
            {"value": "VERIFIED_COMPANY", "label": "Zweryfikowana firma"}
        ],
        "jobOfferTypes": [
            {"value": "DRIVER_CATEGORY_C", "label": "Kierowca kat. C"}
        ],
        "jobContractTypes": [{"value": "B2B", "label": "B2B"}],
        "jobWorkModes": [{"value": "NATIONAL", "label": "Krajowa"}],
        "jobExperienceLevels": [
            {"value": "EXPERIENCE_REQUIRED", "label": "Wymagane doświadczenie"}
        ],
        "jobSalaryRanges": [
            {"value": "FROM_6000_TO_9000", "label": "6 000-9 000 PLN"},
            {"value": "FROM_9000_TO_12000", "label": "9 000-12 000 PLN"},
        ],
        "tags": [{"value": "praca", "label": "Praca"}],
    }
