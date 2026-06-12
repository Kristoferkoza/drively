from django.db.models import QuerySet

from apps.driver_zone.choices import (
    DriverZoneJobSalaryRange,
    DriverZoneMaterialDurationRange,
)
from apps.driver_zone.models import DriverZonePost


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
