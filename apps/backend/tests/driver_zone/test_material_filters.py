from decimal import Decimal

import pytest

from apps.driver_zone.choices import (
    DriverZoneCourseStage,
    DriverZoneLearningCategory,
    DriverZoneMaterialDifficultyLevel,
    DriverZoneMaterialDurationRange,
    DriverZoneMaterialPriceType,
    DriverZoneMaterialType,
    DriverZonePostKind,
)
from tests.driver_zone.helpers import (
    authenticated_client,
    create_post,
)

pytestmark = pytest.mark.django_db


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
