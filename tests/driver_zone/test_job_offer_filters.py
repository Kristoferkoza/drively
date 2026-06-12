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
