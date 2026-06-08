from dataclasses import dataclass
from typing import Iterable
from uuid import UUID

from django.db.models import Q, QuerySet
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneContentReportStatus,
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
    DriverZonePostStatus,
)
from apps.driver_zone.models import (
    DriverZoneCompletedEducationalMaterial,
    DriverZoneContentReport,
    DriverZoneEducationalMaterialRating,
    DriverZonePost,
    DriverZoneSavedEducationalMaterial,
    DriverZoneSavedJobOffer,
    DriverZoneTag,
)


@dataclass(frozen=True)
class DriverZonePostFilters:
    kind: str | None = None
    search: str = ""
    license_category: str = ""
    content_freshness_status: str = ""
    tag: str = ""
    city: str = ""
    material_type: str = ""
    learning_category: str = ""
    course_stage: str = ""
    price_type: str = ""
    material_difficulty_level: str = ""
    material_duration_range: str = ""
    legal_scope: str = ""
    legal_impact_level: str = ""
    legal_alert_only: bool = False
    employer_verification_status: str = ""
    job_offer_type: str = ""
    job_contract_type: str = ""
    job_work_mode: str = ""
    job_experience_level: str = ""
    job_salary_range: str = ""
    sort: str = DriverZonePostSort.NEWEST
    featured_only: bool = False


@dataclass(frozen=True)
class DriverZonePostPage:
    items: Iterable[DriverZonePost]
    total_count: int


@dataclass(frozen=True)
class DriverZoneModerationQueuePage:
    items: Iterable[DriverZonePost]
    total_count: int


@dataclass(frozen=True)
class DriverZoneFilterOption:
    value: str
    label: str


@dataclass(frozen=True)
class DriverZoneFilterOptions:
    license_categories: Iterable[DriverZoneFilterOption]
    cities: Iterable[DriverZoneFilterOption]
    material_types: Iterable[DriverZoneFilterOption]
    learning_categories: Iterable[DriverZoneFilterOption]
    course_stages: Iterable[DriverZoneFilterOption]
    price_types: Iterable[DriverZoneFilterOption]
    material_difficulty_levels: Iterable[DriverZoneFilterOption]
    material_duration_ranges: Iterable[DriverZoneFilterOption]
    legal_scopes: Iterable[DriverZoneFilterOption]
    legal_impact_levels: Iterable[DriverZoneFilterOption]
    content_freshness_statuses: Iterable[DriverZoneFilterOption]
    employer_verification_statuses: Iterable[DriverZoneFilterOption]
    job_offer_types: Iterable[DriverZoneFilterOption]
    job_contract_types: Iterable[DriverZoneFilterOption]
    job_work_modes: Iterable[DriverZoneFilterOption]
    job_experience_levels: Iterable[DriverZoneFilterOption]
    job_salary_ranges: Iterable[DriverZoneFilterOption]
    tags: Iterable[DriverZoneFilterOption]


def published_driver_zone_posts() -> QuerySet[DriverZonePost]:
    now = timezone.now()
    return (
        DriverZonePost.objects.filter(
            status=DriverZonePostStatus.PUBLISHED,
            published_at__lte=now,
        )
        .filter(
            ~Q(kind=DriverZonePostKind.JOB_OFFER)
            | Q(expires_at__isnull=True)
            | Q(expires_at__gt=now)
        )
        .select_related("author")
        .prefetch_related("tags")
    )


def filter_job_salary_range(
    queryset: QuerySet[DriverZonePost],
    salary_range: str,
) -> QuerySet[DriverZonePost]:
    if salary_range == DriverZoneJobSalaryRange.UP_TO_6000:
        return queryset.filter(job_salary_min__lte=6000)

    if salary_range == DriverZoneJobSalaryRange.FROM_6000_TO_9000:
        return queryset.filter(job_salary_max__gte=6000, job_salary_min__lte=9000)

    if salary_range == DriverZoneJobSalaryRange.FROM_9000_TO_12000:
        return queryset.filter(job_salary_max__gte=9000, job_salary_min__lte=12000)

    if salary_range == DriverZoneJobSalaryRange.FROM_12000:
        return queryset.filter(job_salary_max__gte=12000)

    return queryset


def has_posts_in_salary_range(
    queryset: QuerySet[DriverZonePost],
    salary_range: str,
) -> bool:
    return filter_job_salary_range(queryset, salary_range).exists()


def filter_material_duration_range(
    queryset: QuerySet[DriverZonePost],
    duration_range: str,
) -> QuerySet[DriverZonePost]:
    if duration_range == DriverZoneMaterialDurationRange.UP_TO_15:
        return queryset.filter(estimated_learning_minutes__lte=15)

    if duration_range == DriverZoneMaterialDurationRange.FROM_15_TO_30:
        return queryset.filter(
            estimated_learning_minutes__gt=15,
            estimated_learning_minutes__lte=30,
        )

    if duration_range == DriverZoneMaterialDurationRange.FROM_30_TO_60:
        return queryset.filter(
            estimated_learning_minutes__gt=30,
            estimated_learning_minutes__lte=60,
        )

    if duration_range == DriverZoneMaterialDurationRange.FROM_60:
        return queryset.filter(estimated_learning_minutes__gt=60)

    return queryset


def has_posts_in_material_duration_range(
    queryset: QuerySet[DriverZonePost],
    duration_range: str,
) -> bool:
    return filter_material_duration_range(queryset, duration_range).exists()


def active_legal_alert_posts(
    queryset: QuerySet[DriverZonePost],
) -> QuerySet[DriverZonePost]:
    now = timezone.now()
    return queryset.filter(
        kind=DriverZonePostKind.LEGAL_UPDATE,
        is_legal_alert=True,
    ).filter(
        Q(legal_alert_expires_at__isnull=True) | Q(legal_alert_expires_at__gt=now)
    )


def get_reported_driver_zone_post_ids(
    *,
    user,
    posts: Iterable[DriverZonePost],
) -> set[int]:
    if not user.is_authenticated:
        return set()

    post_ids = [post.pk for post in posts]
    if not post_ids:
        return set()

    return set(
        DriverZoneContentReport.objects.filter(
            user=user,
            post_id__in=post_ids,
            status=DriverZoneContentReportStatus.OPEN,
        ).values_list("post_id", flat=True)
    )


def get_saved_driver_zone_post_ids(
    *,
    user,
    posts: Iterable[DriverZonePost],
) -> set[int]:
    if not user.is_authenticated:
        return set()

    material_post_ids = [
        post.pk
        for post in posts
        if post.kind == DriverZonePostKind.EDUCATIONAL_MATERIAL
    ]
    job_offer_post_ids = [
        post.pk for post in posts if post.kind == DriverZonePostKind.JOB_OFFER
    ]
    saved_post_ids: set[int] = set()

    if material_post_ids:
        saved_post_ids.update(
            DriverZoneSavedEducationalMaterial.objects.filter(
                user=user,
                post_id__in=material_post_ids,
            ).values_list("post_id", flat=True)
        )

    if job_offer_post_ids:
        saved_post_ids.update(
            DriverZoneSavedJobOffer.objects.filter(
                user=user,
                post_id__in=job_offer_post_ids,
            ).values_list("post_id", flat=True)
        )

    return saved_post_ids


def get_driver_zone_material_rating_values(
    *,
    user,
    posts: Iterable[DriverZonePost],
) -> dict[int, int]:
    if not user.is_authenticated:
        return {}

    material_post_ids = [
        post.pk
        for post in posts
        if post.kind == DriverZonePostKind.EDUCATIONAL_MATERIAL
    ]
    if not material_post_ids:
        return {}

    return dict(
        DriverZoneEducationalMaterialRating.objects.filter(
            user=user,
            post_id__in=material_post_ids,
        ).values_list("post_id", "value")
    )


def get_completed_driver_zone_material_ids(
    *,
    user,
    posts: Iterable[DriverZonePost],
) -> set[int]:
    if not user.is_authenticated:
        return set()

    material_post_ids = [
        post.pk
        for post in posts
        if post.kind == DriverZonePostKind.EDUCATIONAL_MATERIAL
    ]
    if not material_post_ids:
        return set()

    return set(
        DriverZoneCompletedEducationalMaterial.objects.filter(
            user=user,
            post_id__in=material_post_ids,
        ).values_list("post_id", flat=True)
    )


def saved_educational_material_rows_for_user(
    *,
    user,
) -> QuerySet[DriverZoneSavedEducationalMaterial]:
    now = timezone.now()
    return (
        DriverZoneSavedEducationalMaterial.objects.filter(
            user=user,
            post__status=DriverZonePostStatus.PUBLISHED,
            post__kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
            post__published_at__lte=now,
        )
        .select_related("post", "post__author")
        .prefetch_related("post__tags")
        .order_by("-created_at")
    )


def get_saved_educational_material_page(
    *,
    user,
    offset: int,
    limit: int,
) -> DriverZonePostPage:
    queryset = saved_educational_material_rows_for_user(user=user)
    total_count = queryset.count()
    rows = list(queryset[offset : offset + limit])

    return DriverZonePostPage(
        items=[row.post for row in rows],
        total_count=total_count,
    )


def completed_educational_material_rows_for_user(
    *,
    user,
) -> QuerySet[DriverZoneCompletedEducationalMaterial]:
    now = timezone.now()
    return (
        DriverZoneCompletedEducationalMaterial.objects.filter(
            user=user,
            post__status=DriverZonePostStatus.PUBLISHED,
            post__kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
            post__published_at__lte=now,
        )
        .select_related("post", "post__author")
        .prefetch_related("post__tags")
        .order_by("-completed_at")
    )


def get_completed_educational_material_page(
    *,
    user,
    offset: int,
    limit: int,
) -> DriverZonePostPage:
    queryset = completed_educational_material_rows_for_user(user=user)
    total_count = queryset.count()
    rows = list(queryset[offset : offset + limit])

    return DriverZonePostPage(
        items=[row.post for row in rows],
        total_count=total_count,
    )


def saved_job_offer_rows_for_user(*, user) -> QuerySet[DriverZoneSavedJobOffer]:
    now = timezone.now()
    return (
        DriverZoneSavedJobOffer.objects.filter(
            user=user,
            post__status=DriverZonePostStatus.PUBLISHED,
            post__kind=DriverZonePostKind.JOB_OFFER,
            post__published_at__lte=now,
        )
        .filter(Q(post__expires_at__isnull=True) | Q(post__expires_at__gt=now))
        .select_related("post", "post__author")
        .prefetch_related("post__tags")
        .order_by("-created_at")
    )


def get_saved_job_offer_page(
    *,
    user,
    offset: int,
    limit: int,
) -> DriverZonePostPage:
    queryset = saved_job_offer_rows_for_user(user=user)
    total_count = queryset.count()
    rows = list(queryset[offset : offset + limit])

    return DriverZonePostPage(
        items=[row.post for row in rows],
        total_count=total_count,
    )


def user_driver_zone_submissions(*, user) -> QuerySet[DriverZonePost]:
    return (
        DriverZonePost.objects.filter(author=user)
        .exclude(status=DriverZonePostStatus.ARCHIVED)
        .select_related("author", "reviewed_by")
        .prefetch_related("tags")
        .order_by("-created_at")
    )


def get_user_driver_zone_submission_page(
    *,
    user,
    offset: int,
    limit: int,
) -> DriverZonePostPage:
    queryset = user_driver_zone_submissions(user=user)
    total_count = queryset.count()

    return DriverZonePostPage(
        items=list(queryset[offset : offset + limit]),
        total_count=total_count,
    )


def reported_driver_zone_posts_for_moderation() -> QuerySet[DriverZonePost]:
    return (
        DriverZonePost.objects.filter(
            report_count__gt=0,
            content_reports__status=DriverZoneContentReportStatus.OPEN,
        )
        .exclude(status=DriverZonePostStatus.ARCHIVED)
        .select_related("author", "reviewed_by")
        .prefetch_related("tags", "content_reports", "content_reports__user")
        .distinct()
        .order_by("-report_count", "-updated_at")
    )


def get_reported_driver_zone_post_page_for_moderation(
    *,
    offset: int,
    limit: int,
) -> DriverZoneModerationQueuePage:
    queryset = reported_driver_zone_posts_for_moderation()
    total_count = queryset.count()

    return DriverZoneModerationQueuePage(
        items=list(queryset[offset : offset + limit]),
        total_count=total_count,
    )


def get_reported_driver_zone_post_for_moderation_by_uuid(
    post_uuid,
) -> DriverZonePost | None:
    return reported_driver_zone_posts_for_moderation().filter(uuid=post_uuid).first()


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


def get_choice_filter_options(*, choices, values) -> list[DriverZoneFilterOption]:
    labels = dict(choices.choices)
    return [
        DriverZoneFilterOption(value=value, label=labels[value])
        for value in values
        if value in labels
    ]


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


def get_driver_zone_filter_options(*, kind: str | None) -> DriverZoneFilterOptions:
    queryset = published_driver_zone_posts()

    if kind in DriverZonePostKind.values:
        queryset = queryset.filter(kind=kind)

    license_categories = [
        DriverZoneFilterOption(value=value, label=value)
        for value in queryset.exclude(license_category="")
        .order_by("license_category")
        .values_list("license_category", flat=True)
        .distinct()
    ]
    cities = [
        DriverZoneFilterOption(value=value, label=value)
        for value in queryset.exclude(city="")
        .order_by("city")
        .values_list("city", flat=True)
        .distinct()
    ]
    material_types = get_choice_filter_options(
        choices=DriverZoneMaterialType,
        values=queryset.exclude(material_type="")
        .order_by("material_type")
        .values_list("material_type", flat=True)
        .distinct(),
    )
    learning_categories = get_choice_filter_options(
        choices=DriverZoneLearningCategory,
        values=queryset.exclude(learning_category="")
        .order_by("learning_category")
        .values_list("learning_category", flat=True)
        .distinct(),
    )
    course_stages = get_choice_filter_options(
        choices=DriverZoneCourseStage,
        values=queryset.exclude(course_stage="")
        .order_by("course_stage")
        .values_list("course_stage", flat=True)
        .distinct(),
    )
    price_types = get_choice_filter_options(
        choices=DriverZoneMaterialPriceType,
        values=queryset.exclude(price_type="")
        .order_by("price_type")
        .values_list("price_type", flat=True)
        .distinct(),
    )
    material_difficulty_levels = get_choice_filter_options(
        choices=DriverZoneMaterialDifficultyLevel,
        values=queryset.exclude(material_difficulty_level="")
        .order_by("material_difficulty_level")
        .values_list("material_difficulty_level", flat=True)
        .distinct(),
    )
    material_duration_ranges = [
        DriverZoneFilterOption(value=value, label=label)
        for value, label in DriverZoneMaterialDurationRange.choices
        if has_posts_in_material_duration_range(queryset, value)
    ]
    legal_scopes = get_choice_filter_options(
        choices=DriverZoneLegalUpdateScope,
        values=queryset.exclude(legal_scope="")
        .order_by("legal_scope")
        .values_list("legal_scope", flat=True)
        .distinct(),
    )
    legal_impact_levels = get_choice_filter_options(
        choices=DriverZoneLegalImpactLevel,
        values=queryset.exclude(legal_impact_level="")
        .order_by("legal_impact_level")
        .values_list("legal_impact_level", flat=True)
        .distinct(),
    )
    content_freshness_statuses = get_choice_filter_options(
        choices=DriverZoneContentFreshnessStatus,
        values=queryset.order_by("content_freshness_status")
        .values_list("content_freshness_status", flat=True)
        .distinct(),
    )
    employer_verification_statuses = get_choice_filter_options(
        choices=DriverZoneEmployerVerificationStatus,
        values=queryset.exclude(employer_verification_status="")
        .order_by("employer_verification_status")
        .values_list("employer_verification_status", flat=True)
        .distinct(),
    )
    job_offer_types = get_choice_filter_options(
        choices=DriverZoneJobOfferType,
        values=queryset.exclude(job_offer_type="")
        .order_by("job_offer_type")
        .values_list("job_offer_type", flat=True)
        .distinct(),
    )
    job_contract_types = get_choice_filter_options(
        choices=DriverZoneJobContractType,
        values=queryset.exclude(job_contract_type="")
        .order_by("job_contract_type")
        .values_list("job_contract_type", flat=True)
        .distinct(),
    )
    job_work_modes = get_choice_filter_options(
        choices=DriverZoneJobWorkMode,
        values=queryset.exclude(job_work_mode="")
        .order_by("job_work_mode")
        .values_list("job_work_mode", flat=True)
        .distinct(),
    )
    job_experience_levels = get_choice_filter_options(
        choices=DriverZoneJobExperienceLevel,
        values=queryset.exclude(job_experience_level="")
        .order_by("job_experience_level")
        .values_list("job_experience_level", flat=True)
        .distinct(),
    )
    job_salary_ranges = [
        DriverZoneFilterOption(value=value, label=label)
        for value, label in DriverZoneJobSalaryRange.choices
        if has_posts_in_salary_range(queryset, value)
    ]
    post_ids = queryset.values("pk")
    tags = [
        DriverZoneFilterOption(value=tag.slug, label=tag.label)
        for tag in DriverZoneTag.objects.filter(posts__pk__in=post_ids)
        .order_by("label")
        .distinct()
    ]

    return DriverZoneFilterOptions(
        license_categories=license_categories,
        cities=cities,
        material_types=material_types,
        learning_categories=learning_categories,
        course_stages=course_stages,
        price_types=price_types,
        material_difficulty_levels=material_difficulty_levels,
        material_duration_ranges=material_duration_ranges,
        legal_scopes=legal_scopes,
        legal_impact_levels=legal_impact_levels,
        content_freshness_statuses=content_freshness_statuses,
        employer_verification_statuses=employer_verification_statuses,
        job_offer_types=job_offer_types,
        job_contract_types=job_contract_types,
        job_work_modes=job_work_modes,
        job_experience_levels=job_experience_levels,
        job_salary_ranges=job_salary_ranges,
        tags=tags,
    )


def get_published_driver_zone_post_by_uuid(post_uuid: UUID) -> DriverZonePost | None:
    return published_driver_zone_posts().filter(uuid=post_uuid).first()


def pending_driver_zone_submissions_for_moderation() -> QuerySet[DriverZonePost]:
    return (
        DriverZonePost.objects.filter(
            status=DriverZonePostStatus.PENDING,
            report_count=0,
        )
        .select_related("author", "reviewed_by")
        .prefetch_related("tags")
        .order_by("created_at")
    )


def get_pending_driver_zone_submission_page_for_moderation(
    *,
    offset: int,
    limit: int,
) -> DriverZoneModerationQueuePage:
    queryset = pending_driver_zone_submissions_for_moderation()
    total_count = queryset.count()

    return DriverZoneModerationQueuePage(
        items=list(queryset[offset : offset + limit]),
        total_count=total_count,
    )


def get_pending_driver_zone_submission_for_moderation_by_uuid(
    post_uuid,
) -> DriverZonePost | None:
    return (
        pending_driver_zone_submissions_for_moderation()
        .filter(uuid=post_uuid)
        .first()
    )
