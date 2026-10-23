from datetime import timedelta

from django.db.models import QuerySet
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneDateRange,
    DriverZoneMaterialDurationRange,
)
from apps.driver_zone.models import DriverZonePost

# Minutes each range starts above and ends at; the filter, the label and the options read it.
_MATERIAL_DURATION_BOUNDS: dict[str, tuple[int | None, int | None]] = {
    DriverZoneMaterialDurationRange.UP_TO_15: (None, 15),
    DriverZoneMaterialDurationRange.FROM_15_TO_30: (15, 30),
    DriverZoneMaterialDurationRange.FROM_30_TO_60: (30, 60),
    DriverZoneMaterialDurationRange.FROM_60: (60, None),
}


def get_material_duration_range(minutes: int) -> DriverZoneMaterialDurationRange:
    return next(
        DriverZoneMaterialDurationRange(value)
        for value, (above, up_to) in _MATERIAL_DURATION_BOUNDS.items()
        if (above is None or minutes > above) and (up_to is None or minutes <= up_to)
    )


def filter_material_duration_range(
    queryset: QuerySet[DriverZonePost],
    duration_range: str,
) -> QuerySet[DriverZonePost]:
    above, up_to = _MATERIAL_DURATION_BOUNDS.get(duration_range, (None, None))
    if above is not None:
        queryset = queryset.filter(estimated_learning_minutes__gt=above)
    if up_to is not None:
        queryset = queryset.filter(estimated_learning_minutes__lte=up_to)
    return queryset


# Both callers ask the same five questions; only the point they count from
# differs, so the offsets live in one table instead of two switch statements.
_RANGE_OFFSETS: dict[str, tuple[int, int]] = {
    DriverZoneDateRange.LAST_7_DAYS: (-7, 0),
    DriverZoneDateRange.LAST_30_DAYS: (-30, 0),
    DriverZoneDateRange.LAST_90_DAYS: (-90, 0),
    DriverZoneDateRange.NEXT_30_DAYS: (0, 30),
}


def _filter_range(
    queryset: QuerySet[DriverZonePost],
    *,
    field_name: str,
    date_range: str,
    reference,
) -> QuerySet[DriverZonePost]:
    offsets = _RANGE_OFFSETS.get(date_range)
    if offsets is not None:
        start, end = offsets
        return queryset.filter(
            **{
                f"{field_name}__gte": reference + timedelta(days=start),
                f"{field_name}__lte": reference + timedelta(days=end),
            }
        )

    if date_range == DriverZoneDateRange.OLDER_THAN_90_DAYS:
        return queryset.filter(**{f"{field_name}__lt": reference - timedelta(days=90)})

    return queryset


def filter_datetime_range(
    queryset: QuerySet[DriverZonePost],
    *,
    field_name: str,
    date_range: str,
) -> QuerySet[DriverZonePost]:
    return _filter_range(
        queryset,
        field_name=field_name,
        date_range=date_range,
        reference=timezone.now(),
    )


def filter_date_range(
    queryset: QuerySet[DriverZonePost],
    *,
    field_name: str,
    date_range: str,
) -> QuerySet[DriverZonePost]:
    return _filter_range(
        queryset,
        field_name=field_name,
        date_range=date_range,
        reference=timezone.localdate(),
    )


def has_posts_in_datetime_range(
    queryset: QuerySet[DriverZonePost],
    *,
    field_name: str,
    date_range: str,
) -> bool:
    return filter_datetime_range(
        queryset.exclude(**{f"{field_name}__isnull": True}),
        field_name=field_name,
        date_range=date_range,
    ).exists()


def has_posts_in_date_range(
    queryset: QuerySet[DriverZonePost],
    *,
    field_name: str,
    date_range: str,
) -> bool:
    return filter_date_range(
        queryset.exclude(**{f"{field_name}__isnull": True}),
        field_name=field_name,
        date_range=date_range,
    ).exists()
