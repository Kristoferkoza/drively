from uuid import UUID

from django.db.models import Q, QuerySet

from apps.driver_zone.choices import (
    DriverZoneAuthorVerificationStatus,
    DriverZoneContentFreshnessStatus,
    DriverZoneCourseStage,
    DriverZoneDateRange,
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
from apps.driver_zone.models import DriverZonePost
from apps.driver_zone.selectors.posts.querysets import (
    active_legal_alert_posts,
    published_driver_zone_posts,
)
from apps.driver_zone.selectors.posts.ranges import (
    filter_date_range,
    filter_datetime_range,
    filter_job_salary_range,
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

    search = filters.search.strip()
    if search:
        queryset = queryset.filter(
            Q(title__icontains=search)
            | Q(excerpt__icontains=search)
            | Q(content__icontains=search)
            | Q(author_name__icontains=search)
            | Q(organization_name__icontains=search)
            | Q(content_freshness_status__icontains=search)
            | Q(content_freshness_note__icontains=search)
            | Q(employer_description__icontains=search)
            | Q(employer_website_url__icontains=search)
            | Q(employer_verification_status__icontains=search)
            | Q(city__icontains=search)
            | Q(material_type__icontains=search)
            | Q(learning_category__icontains=search)
            | Q(course_stage__icontains=search)
            | Q(price_type__icontains=search)
            | Q(material_difficulty_level__icontains=search)
            | Q(learning_goal__icontains=search)
            | Q(practice_tasks__icontains=search)
            | Q(recommended_after_problem__icontains=search)
            | Q(legal_scope__icontains=search)
            | Q(legal_impact_level__icontains=search)
            | Q(legal_alert_title__icontains=search)
            | Q(legal_alert_summary__icontains=search)
            | Q(summary_for_learners__icontains=search)
            | Q(summary_for_schools__icontains=search)
            | Q(summary_for_instructors__icontains=search)
            | Q(summary_for_professional_drivers__icontains=search)
            | Q(checked_by_name__icontains=search)
            | Q(checked_by_role__icontains=search)
            | Q(author_role__icontains=search)
            | Q(author_city__icontains=search)
            | Q(author_school_name__icontains=search)
            | Q(author_bio__icontains=search)
            | Q(author_verification_status__icontains=search)
            | Q(job_offer_type__icontains=search)
            | Q(job_contract_type__icontains=search)
            | Q(job_requirements__icontains=search)
            | Q(job_responsibilities__icontains=search)
            | Q(job_work_system__icontains=search)
            | Q(job_salary__icontains=search)
            | Q(job_benefits__icontains=search)
            | Q(job_experience_level__icontains=search)
            | Q(tags__label__icontains=search)
            | Q(tags__slug__icontains=search)
        ).distinct()

    if filters.license_category:
        queryset = queryset.filter(
            license_category__iexact=filters.license_category
        )

    if filters.city:
        queryset = queryset.filter(city__iexact=filters.city)

    if filters.featured_only:
        queryset = queryset.filter(is_featured=True)

    if filters.content_freshness_status in DriverZoneContentFreshnessStatus.values:
        queryset = queryset.filter(
            content_freshness_status=filters.content_freshness_status
        )

    if filters.material_type in DriverZoneMaterialType.values:
        queryset = queryset.filter(material_type=filters.material_type)

    if filters.learning_category in DriverZoneLearningCategory.values:
        queryset = queryset.filter(learning_category=filters.learning_category)

    if filters.course_stage in DriverZoneCourseStage.values:
        queryset = queryset.filter(course_stage=filters.course_stage)

    if filters.price_type in DriverZoneMaterialPriceType.values:
        queryset = queryset.filter(price_type=filters.price_type)

    if filters.material_difficulty_level in DriverZoneMaterialDifficultyLevel.values:
        queryset = queryset.filter(
            material_difficulty_level=filters.material_difficulty_level
        )

    if filters.material_duration_range in DriverZoneMaterialDurationRange.values:
        queryset = filter_material_duration_range(
            queryset,
            filters.material_duration_range,
        )

    if filters.author_verification_status in DriverZoneAuthorVerificationStatus.values:
        queryset = queryset.filter(
            author_verification_status=filters.author_verification_status
        )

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

    if filters.employer_verification_status in DriverZoneEmployerVerificationStatus.values:
        queryset = queryset.filter(
            employer_verification_status=filters.employer_verification_status
        )

    if filters.job_offer_type in DriverZoneJobOfferType.values:
        queryset = queryset.filter(job_offer_type=filters.job_offer_type)

    if filters.job_contract_type in DriverZoneJobContractType.values:
        queryset = queryset.filter(job_contract_type=filters.job_contract_type)

    if filters.job_work_mode in DriverZoneJobWorkMode.values:
        queryset = queryset.filter(job_work_mode=filters.job_work_mode)

    if filters.job_experience_level in DriverZoneJobExperienceLevel.values:
        queryset = queryset.filter(job_experience_level=filters.job_experience_level)

    if filters.job_salary_range in DriverZoneJobSalaryRange.values:
        queryset = filter_job_salary_range(queryset, filters.job_salary_range)

    if filters.tag:
        queryset = queryset.filter(tags__slug=filters.tag)

    return queryset


def sort_driver_zone_posts(
    queryset: QuerySet[DriverZonePost],
    filters: DriverZonePostFilters,
) -> QuerySet[DriverZonePost]:
    if filters.sort == DriverZonePostSort.FEATURED:
        return queryset.order_by("-is_featured", "-published_at", "-created_at")

    if (
        filters.kind == DriverZonePostKind.EDUCATIONAL_MATERIAL
        and filters.sort == DriverZonePostSort.HIGHEST_RATED
    ):
        return queryset.order_by(
            "-rating_average",
            "-rating_count",
            "-published_at",
            "-created_at",
        )

    if filters.sort == DriverZonePostSort.POPULAR:
        return queryset.order_by(
            "-view_count",
            "-cta_click_count",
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
