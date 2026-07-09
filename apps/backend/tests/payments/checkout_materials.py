from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneCourseStage,
    DriverZoneLearningCategory,
    DriverZoneMaterialDifficultyLevel,
    DriverZoneMaterialPriceType,
    DriverZoneMaterialType,
    DriverZonePostKind,
    DriverZonePostStatus,
)
from apps.driver_zone.models import DriverZonePost


def create_paid_driver_zone_material(
    *,
    title: str,
    is_premium_included: bool,
) -> DriverZonePost:
    return DriverZonePost.objects.create(
        kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
        status=DriverZonePostStatus.PUBLISHED,
        title=title,
        excerpt=f"Preview materiału: {title}",
        content=f"Pełna treść materiału premium: {title}. " * 5,
        material_type=DriverZoneMaterialType.ARTICLE,
        learning_category=DriverZoneLearningCategory.PRACTICAL_EXAM,
        course_stage=DriverZoneCourseStage.BEFORE_STATE_EXAM,
        price_type=DriverZoneMaterialPriceType.PAID,
        material_difficulty_level=DriverZoneMaterialDifficultyLevel.INTERMEDIATE,
        estimated_learning_minutes=35,
        learning_goal="Przećwiczyć konkretny problem przed egzaminem praktycznym.",
        price_amount=39,
        price_currency="PLN",
        is_drively_intermediated=True,
        is_premium_included=is_premium_included,
        published_at=timezone.now(),
    )
