from django.db.models import QuerySet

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
)
from apps.driver_zone.models import DriverZonePost, DriverZoneTag
from apps.driver_zone.selectors.posts.querysets import published_driver_zone_posts
from apps.driver_zone.selectors.posts.ranges import (
    get_material_duration_range,
    has_posts_in_date_range,
    has_posts_in_datetime_range,
)
from apps.driver_zone.selectors.posts.types import (
    DriverZoneFilterOption,
    DriverZoneFilterOptions,
)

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

_MATERIAL = DriverZonePostKind.EDUCATIONAL_MATERIAL
_LEGAL = DriverZonePostKind.LEGAL_UPDATE

# Option list, model field, its choices, and the kind it belongs to (None: every kind).
_CHOICE_FIELDS = (
    ("material_types", "material_type", DriverZoneMaterialType, _MATERIAL),
    ("learning_categories", "learning_category", DriverZoneLearningCategory, _MATERIAL),
    ("course_stages", "course_stage", DriverZoneCourseStage, _MATERIAL),
    (
        "material_difficulty_levels",
        "material_difficulty_level",
        DriverZoneMaterialDifficultyLevel,
        _MATERIAL,
    ),
    (
        "author_verification_statuses",
        "author_verification_status",
        DriverZoneAuthorVerificationStatus,
        _MATERIAL,
    ),
    ("legal_scopes", "legal_scope", DriverZoneLegalUpdateScope, _LEGAL),
    ("legal_impact_levels", "legal_impact_level", DriverZoneLegalImpactLevel, _LEGAL),
    (
        "content_freshness_statuses",
        "content_freshness_status",
        DriverZoneContentFreshnessStatus,
        None,
    ),
)

# Option list, model field, the ranges offered and the check for a post inside one.
_DATE_FIELDS = (
    ("published_at_ranges", "published_at", PUBLICATION_DATE_RANGES, has_posts_in_datetime_range),
    ("effective_from_ranges", "effective_from", EFFECTIVE_DATE_RANGES, has_posts_in_date_range),
    (
        "last_verified_at_ranges",
        "last_verified_at",
        VERIFICATION_DATE_RANGES,
        has_posts_in_datetime_range,
    ),
)


def _distinct_values(queryset: QuerySet[DriverZonePost], field_name: str) -> QuerySet:
    return (
        queryset.exclude(**{field_name: ""})
        .order_by(field_name)
        .values_list(field_name, flat=True)
        .distinct()
    )


def _value_options(
    queryset: QuerySet[DriverZonePost], field_name: str
) -> list[DriverZoneFilterOption]:
    return [
        DriverZoneFilterOption(value=value, label=value)
        for value in _distinct_values(queryset, field_name)
    ]


def _choice_options(
    queryset: QuerySet[DriverZonePost], field_name: str, choices
) -> list[DriverZoneFilterOption]:
    labels = dict(choices.choices)
    return [
        DriverZoneFilterOption(value=value, label=labels[value])
        for value in _distinct_values(queryset, field_name)
        if value in labels
    ]


def _date_range_options(
    queryset: QuerySet[DriverZonePost], field_name: str, ranges, has_posts
) -> list[DriverZoneFilterOption]:
    labels = dict(DriverZoneDateRange.choices)
    return [
        DriverZoneFilterOption(value=value, label=labels[value])
        for value in ranges
        if has_posts(queryset, field_name=field_name, date_range=value)
    ]


def _material_duration_options(
    queryset: QuerySet[DriverZonePost],
) -> list[DriverZoneFilterOption]:
    present = {
        get_material_duration_range(minutes)
        for minutes in queryset.order_by()
        .values_list("estimated_learning_minutes", flat=True)
        .distinct()
        if minutes is not None
    }
    return [
        DriverZoneFilterOption(value=value, label=label)
        for value, label in DriverZoneMaterialDurationRange.choices
        if value in present
    ]


def get_driver_zone_filter_options(*, kind: str | None) -> DriverZoneFilterOptions:
    queryset = published_driver_zone_posts()
    requested_kind = kind if kind in DriverZonePostKind.values else None

    if requested_kind:
        queryset = queryset.filter(kind=requested_kind)

    def offered(field_kind) -> bool:
        return field_kind is None or requested_kind in (None, field_kind)

    post_ids = queryset.values("pk")
    options = {
        "license_categories": _value_options(queryset, "license_category"),
        "cities": _value_options(queryset, "city"),
        "material_duration_ranges": (
            _material_duration_options(queryset) if offered(_MATERIAL) else []
        ),
        "tags": [
            DriverZoneFilterOption(value=tag.slug, label=tag.label)
            for tag in DriverZoneTag.objects.filter(posts__pk__in=post_ids)
            .order_by("label")
            .distinct()
        ],
    }
    for name, field_name, choices, field_kind in _CHOICE_FIELDS:
        options[name] = (
            _choice_options(queryset, field_name, choices) if offered(field_kind) else []
        )
    for name, field_name, ranges, has_posts in _DATE_FIELDS:
        options[name] = (
            _date_range_options(queryset, field_name, ranges, has_posts) if offered(_LEGAL) else []
        )

    return DriverZoneFilterOptions(**options)
