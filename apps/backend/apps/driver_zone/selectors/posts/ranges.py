from datetime import timedelta

from django.db.models import QuerySet
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneDateRange,
    DriverZoneMaterialDurationRange,
)
from apps.driver_zone.models import DriverZonePost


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


def filter_datetime_range(
    queryset: QuerySet[DriverZonePost],
    *,
    field_name: str,
    date_range: str,
) -> QuerySet[DriverZonePost]:
    now = timezone.now()

    if date_range == DriverZoneDateRange.LAST_7_DAYS:
        return queryset.filter(
            **{
                f"{field_name}__gte": now - timedelta(days=7),
                f"{field_name}__lte": now,
            }
        )

    if date_range == DriverZoneDateRange.LAST_30_DAYS:
        return queryset.filter(
            **{
                f"{field_name}__gte": now - timedelta(days=30),
                f"{field_name}__lte": now,
            }
        )

    if date_range == DriverZoneDateRange.LAST_90_DAYS:
        return queryset.filter(
            **{
                f"{field_name}__gte": now - timedelta(days=90),
                f"{field_name}__lte": now,
            }
        )

    if date_range == DriverZoneDateRange.NEXT_30_DAYS:
        return queryset.filter(
            **{
                f"{field_name}__gte": now,
                f"{field_name}__lte": now + timedelta(days=30),
            }
        )

    if date_range == DriverZoneDateRange.OLDER_THAN_90_DAYS:
        return queryset.filter(**{f"{field_name}__lt": now - timedelta(days=90)})

    return queryset


def filter_date_range(
    queryset: QuerySet[DriverZonePost],
    *,
    field_name: str,
    date_range: str,
) -> QuerySet[DriverZonePost]:
    today = timezone.localdate()

    if date_range == DriverZoneDateRange.LAST_7_DAYS:
        return queryset.filter(
            **{
                f"{field_name}__gte": today - timedelta(days=7),
                f"{field_name}__lte": today,
            }
        )

    if date_range == DriverZoneDateRange.LAST_30_DAYS:
        return queryset.filter(
            **{
                f"{field_name}__gte": today - timedelta(days=30),
                f"{field_name}__lte": today,
            }
        )

    if date_range == DriverZoneDateRange.LAST_90_DAYS:
        return queryset.filter(
            **{
                f"{field_name}__gte": today - timedelta(days=90),
                f"{field_name}__lte": today,
            }
        )

    if date_range == DriverZoneDateRange.NEXT_30_DAYS:
        return queryset.filter(
            **{
                f"{field_name}__gte": today,
                f"{field_name}__lte": today + timedelta(days=30),
            }
        )

    if date_range == DriverZoneDateRange.OLDER_THAN_90_DAYS:
        return queryset.filter(**{f"{field_name}__lt": today - timedelta(days=90)})

    return queryset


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
