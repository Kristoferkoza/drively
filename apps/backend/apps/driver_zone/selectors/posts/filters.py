from uuid import UUID

from django.db.models import QuerySet

from apps.common.search import filter_by_words
from apps.driver_zone.choices import (
    DriverZoneAuthorVerificationStatus,
    DriverZoneContentFreshnessStatus,
    DriverZoneCourseStage,
    DriverZoneDateRange,
    DriverZoneLearningCategory,
    DriverZoneLegalImpactLevel,
    DriverZoneLegalUpdateScope,
    DriverZoneMaterialDifficultyLevel,
    DriverZoneMaterialDurationRange,
    DriverZoneMaterialType,
    DriverZonePostKind,
    DriverZonePostSort,
)
from apps.driver_zone.models import DriverZonePost
from apps.driver_zone.selectors.posts.querysets import (
    active_legal_alert_posts,
    published_driver_zone_posts,
)
from apps.driver_zone.selectors.posts.ranges import (
    filter_date_range,
    filter_datetime_range,
    filter_material_duration_range,
)
from apps.driver_zone.selectors.posts.types import (
    DriverZonePostFilters,
    DriverZonePostPage,
)


def filter_driver_zone_posts(
    queryset: QuerySet[DriverZonePost],
    filters: DriverZonePostFilters,
) -> QuerySet[DriverZonePost]:
    if filters.kind in DriverZonePostKind.values:
        queryset = queryset.filter(kind=filters.kind)

    # Tags are many-valued, so a row can match through several of them.
    search = filters.search.strip()
    if search:
        queryset = filter_by_words(
            queryset,
            search,
            (
                "title",
                "excerpt",
                "content",
                "author_name",
                "organization_name",
                "content_freshness_status",
                "content_freshness_note",
                "city",
                "material_type",
                "learning_category",
                "course_stage",
                "material_difficulty_level",
                "learning_goal",
                "practice_tasks",
                "recommended_after_problem",
                "legal_scope",
                "legal_impact_level",
                "legal_alert_title",
                "legal_alert_summary",
                "summary_for_learners",
                "summary_for_schools",
                "summary_for_instructors",
                "summary_for_professional_drivers",
                "checked_by_name",
                "checked_by_role",
                "author_role",
                "author_city",
                "author_school_name",
                "author_bio",
                "author_verification_status",
                "tags__label",
                "tags__slug",
            ),
        ).distinct()

    if filters.license_category:
        queryset = queryset.filter(license_category__iexact=filters.license_category)

    if filters.city:
        queryset = queryset.filter(city__iexact=filters.city)

    if filters.featured_only:
        queryset = queryset.filter(is_featured=True)

    if filters.content_freshness_status in DriverZoneContentFreshnessStatus.values:
        queryset = queryset.filter(content_freshness_status=filters.content_freshness_status)

    if filters.material_type in DriverZoneMaterialType.values:
        queryset = queryset.filter(material_type=filters.material_type)

    if filters.learning_category in DriverZoneLearningCategory.values:
        queryset = queryset.filter(learning_category=filters.learning_category)

    if filters.course_stage in DriverZoneCourseStage.values:
        queryset = queryset.filter(course_stage=filters.course_stage)

    if filters.material_difficulty_level in DriverZoneMaterialDifficultyLevel.values:
        queryset = queryset.filter(material_difficulty_level=filters.material_difficulty_level)

    if filters.material_duration_range in DriverZoneMaterialDurationRange.values:
        queryset = filter_material_duration_range(
            queryset,
            filters.material_duration_range,
        )

    if filters.author_verification_status in DriverZoneAuthorVerificationStatus.values:
        queryset = queryset.filter(author_verification_status=filters.author_verification_status)

    if filters.published_at_range in DriverZoneDateRange.values:
        queryset = filter_datetime_range(
            queryset,
            field_name="published_at",
            date_range=filters.published_at_range,
        )

    if filters.effective_from_range in DriverZoneDateRange.values:
        queryset = filter_date_range(
            queryset,
            field_name="effective_from",
            date_range=filters.effective_from_range,
        )

    if filters.last_verified_at_range in DriverZoneDateRange.values:
        queryset = filter_datetime_range(
            queryset,
            field_name="last_verified_at",
            date_range=filters.last_verified_at_range,
        )

    if filters.legal_scope in DriverZoneLegalUpdateScope.values:
        queryset = queryset.filter(legal_scope=filters.legal_scope)

    if filters.legal_impact_level in DriverZoneLegalImpactLevel.values:
        queryset = queryset.filter(legal_impact_level=filters.legal_impact_level)

    if filters.legal_alert_only:
        queryset = active_legal_alert_posts(queryset)

    if filters.tag:
        queryset = queryset.filter(tags__slug=filters.tag)

    return queryset


def sort_driver_zone_posts(
    queryset: QuerySet[DriverZonePost],
    filters: DriverZonePostFilters,
) -> QuerySet[DriverZonePost]:
    if filters.sort == DriverZonePostSort.FEATURED:
        return queryset.order_by("-is_featured", "-published_at", "-created_at")

    if filters.sort == DriverZonePostSort.POPULAR:
        return queryset.order_by(
            "-view_count",
            "-published_at",
            "-created_at",
        )

    return queryset.order_by("-published_at", "-created_at")


def get_driver_zone_post_page(
    *,
    filters: DriverZonePostFilters,
    offset: int,
    limit: int,
) -> DriverZonePostPage:
    queryset = filter_driver_zone_posts(published_driver_zone_posts(), filters)
    queryset = sort_driver_zone_posts(queryset, filters)

    total_count = queryset.count()
    return DriverZonePostPage(
        items=queryset[offset : offset + limit],
        total_count=total_count,
    )


def get_published_driver_zone_post_by_uuid(post_uuid: UUID) -> DriverZonePost | None:
    return published_driver_zone_posts().filter(uuid=post_uuid).first()
