from django.db.models import Q, QuerySet
from django.utils import timezone

from apps.driver_zone.choices import DriverZonePostKind, DriverZonePostStatus
from apps.driver_zone.models import (
    DriverZoneCompletedEducationalMaterial,
    DriverZoneSavedEducationalMaterial,
    DriverZoneSavedJobOffer,
)
from apps.driver_zone.selectors.posts.types import DriverZonePostPage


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
