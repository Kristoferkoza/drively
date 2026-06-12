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
)
from apps.driver_zone.models import DriverZoneTag
from apps.driver_zone.selectors.posts.querysets import published_driver_zone_posts
from apps.driver_zone.selectors.posts.ranges import (
    has_posts_in_date_range,
    has_posts_in_datetime_range,
    has_posts_in_material_duration_range,
    has_posts_in_salary_range,
)
from apps.driver_zone.selectors.posts.types import (
    DriverZoneFilterOption,
    DriverZoneFilterOptions,
)


def get_choice_filter_options(*, choices, values) -> list[DriverZoneFilterOption]:
    labels = dict(choices.choices)
    return [
        DriverZoneFilterOption(value=value, label=labels[value])
        for value in values
        if value in labels
    ]


def get_driver_zone_date_range_filter_options(
    *,
    values: tuple[str, ...],
    predicate,
) -> list[DriverZoneFilterOption]:
    labels = dict(DriverZoneDateRange.choices)
    return [
        DriverZoneFilterOption(value=value, label=labels[value])
        for value in values
        if value in labels and predicate(value)
    ]


PUBLICATION_DATE_RANGES = (
    DriverZoneDateRange.LAST_7_DAYS,
    DriverZoneDateRange.LAST_30_DAYS,
    DriverZoneDateRange.LAST_90_DAYS,
    DriverZoneDateRange.OLDER_THAN_90_DAYS,
)

EFFECTIVE_DATE_RANGES = (
    DriverZoneDateRange.LAST_30_DAYS,
    DriverZoneDateRange.NEXT_30_DAYS,
    DriverZoneDateRange.LAST_90_DAYS,
    DriverZoneDateRange.OLDER_THAN_90_DAYS,
)

VERIFICATION_DATE_RANGES = (
    DriverZoneDateRange.LAST_30_DAYS,
    DriverZoneDateRange.LAST_90_DAYS,
    DriverZoneDateRange.OLDER_THAN_90_DAYS,
)


def get_driver_zone_filter_options(*, kind: str | None) -> DriverZoneFilterOptions:
    queryset = published_driver_zone_posts()
    requested_kind = kind if kind in DriverZonePostKind.values else None

    if requested_kind:
        queryset = queryset.filter(kind=requested_kind)

    include_material_filters = requested_kind in (
        None,
        DriverZonePostKind.EDUCATIONAL_MATERIAL,
    )
    include_legal_filters = requested_kind in (None, DriverZonePostKind.LEGAL_UPDATE)
    include_job_filters = requested_kind in (None, DriverZonePostKind.JOB_OFFER)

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
    material_types = (
        get_choice_filter_options(
            choices=DriverZoneMaterialType,
            values=queryset.exclude(material_type="")
            .order_by("material_type")
            .values_list("material_type", flat=True)
            .distinct(),
        )
        if include_material_filters
        else []
    )
    learning_categories = (
        get_choice_filter_options(
            choices=DriverZoneLearningCategory,
            values=queryset.exclude(learning_category="")
            .order_by("learning_category")
            .values_list("learning_category", flat=True)
            .distinct(),
        )
        if include_material_filters
        else []
    )
    course_stages = (
        get_choice_filter_options(
            choices=DriverZoneCourseStage,
            values=queryset.exclude(course_stage="")
            .order_by("course_stage")
            .values_list("course_stage", flat=True)
            .distinct(),
        )
        if include_material_filters
        else []
    )
    price_types = (
        get_choice_filter_options(
            choices=DriverZoneMaterialPriceType,
            values=queryset.exclude(price_type="")
            .order_by("price_type")
            .values_list("price_type", flat=True)
            .distinct(),
        )
        if include_material_filters
        else []
    )
    material_difficulty_levels = (
        get_choice_filter_options(
            choices=DriverZoneMaterialDifficultyLevel,
            values=queryset.exclude(material_difficulty_level="")
            .order_by("material_difficulty_level")
            .values_list("material_difficulty_level", flat=True)
            .distinct(),
        )
        if include_material_filters
        else []
    )
    material_duration_ranges = (
        [
            DriverZoneFilterOption(value=value, label=label)
            for value, label in DriverZoneMaterialDurationRange.choices
            if has_posts_in_material_duration_range(queryset, value)
        ]
        if include_material_filters
        else []
    )
    author_verification_statuses = (
        get_choice_filter_options(
            choices=DriverZoneAuthorVerificationStatus,
            values=queryset.exclude(author_verification_status="")
            .order_by("author_verification_status")
            .values_list("author_verification_status", flat=True)
            .distinct(),
        )
        if include_material_filters
        else []
    )
    published_at_ranges = (
        get_driver_zone_date_range_filter_options(
            values=PUBLICATION_DATE_RANGES,
            predicate=lambda value: has_posts_in_datetime_range(
                queryset,
                field_name="published_at",
                date_range=value,
            ),
        )
        if include_legal_filters
        else []
    )
    effective_from_ranges = (
        get_driver_zone_date_range_filter_options(
            values=EFFECTIVE_DATE_RANGES,
            predicate=lambda value: has_posts_in_date_range(
                queryset,
                field_name="effective_from",
                date_range=value,
            ),
        )
        if include_legal_filters
        else []
    )
    last_verified_at_ranges = (
        get_driver_zone_date_range_filter_options(
            values=VERIFICATION_DATE_RANGES,
            predicate=lambda value: has_posts_in_datetime_range(
                queryset,
                field_name="last_verified_at",
                date_range=value,
            ),
        )
        if include_legal_filters
        else []
    )
    legal_scopes = (
        get_choice_filter_options(
            choices=DriverZoneLegalUpdateScope,
            values=queryset.exclude(legal_scope="")
            .order_by("legal_scope")
            .values_list("legal_scope", flat=True)
            .distinct(),
        )
        if include_legal_filters
        else []
    )
    legal_impact_levels = (
        get_choice_filter_options(
            choices=DriverZoneLegalImpactLevel,
            values=queryset.exclude(legal_impact_level="")
            .order_by("legal_impact_level")
            .values_list("legal_impact_level", flat=True)
            .distinct(),
        )
        if include_legal_filters
        else []
    )
    content_freshness_statuses = get_choice_filter_options(
        choices=DriverZoneContentFreshnessStatus,
        values=queryset.order_by("content_freshness_status")
        .values_list("content_freshness_status", flat=True)
        .distinct(),
    )
    employer_verification_statuses = (
        get_choice_filter_options(
            choices=DriverZoneEmployerVerificationStatus,
            values=queryset.exclude(employer_verification_status="")
            .order_by("employer_verification_status")
            .values_list("employer_verification_status", flat=True)
            .distinct(),
        )
        if include_job_filters
        else []
    )
    job_offer_types = (
        get_choice_filter_options(
            choices=DriverZoneJobOfferType,
            values=queryset.exclude(job_offer_type="")
            .order_by("job_offer_type")
            .values_list("job_offer_type", flat=True)
            .distinct(),
        )
        if include_job_filters
        else []
    )
    job_contract_types = (
        get_choice_filter_options(
            choices=DriverZoneJobContractType,
            values=queryset.exclude(job_contract_type="")
            .order_by("job_contract_type")
            .values_list("job_contract_type", flat=True)
            .distinct(),
        )
        if include_job_filters
        else []
    )
    job_work_modes = (
        get_choice_filter_options(
            choices=DriverZoneJobWorkMode,
            values=queryset.exclude(job_work_mode="")
            .order_by("job_work_mode")
            .values_list("job_work_mode", flat=True)
            .distinct(),
        )
        if include_job_filters
        else []
    )
    job_experience_levels = (
        get_choice_filter_options(
            choices=DriverZoneJobExperienceLevel,
            values=queryset.exclude(job_experience_level="")
            .order_by("job_experience_level")
            .values_list("job_experience_level", flat=True)
            .distinct(),
        )
        if include_job_filters
        else []
    )
    job_salary_ranges = (
        [
            DriverZoneFilterOption(value=value, label=label)
            for value, label in DriverZoneJobSalaryRange.choices
            if has_posts_in_salary_range(queryset, value)
        ]
        if include_job_filters
        else []
    )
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
        author_verification_statuses=author_verification_statuses,
        published_at_ranges=published_at_ranges,
        effective_from_ranges=effective_from_ranges,
        last_verified_at_ranges=last_verified_at_ranges,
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
