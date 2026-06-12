from typing import Iterable

from apps.driver_zone.choices import (
    DriverZoneContentReportStatus,
    DriverZonePostKind,
)
from apps.driver_zone.models import (
    DriverZoneCompletedEducationalMaterial,
    DriverZoneContentReport,
    DriverZoneEducationalMaterialRating,
    DriverZonePost,
    DriverZoneSavedEducationalMaterial,
    DriverZoneSavedJobOffer,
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
