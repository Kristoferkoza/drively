from collections.abc import Iterable

from apps.driver_zone.choices import (
    DriverZonePostKind,
)
from apps.driver_zone.models import (
    DriverZoneCompletedEducationalMaterial,
    DriverZonePost,
    DriverZoneSavedEducationalMaterial,
)


def _material_ids_marked_in(model, *, user, posts: Iterable[DriverZonePost]) -> set[int]:
    if not user.is_authenticated:
        return set()

    material_post_ids = [
        post.pk for post in posts if post.kind == DriverZonePostKind.EDUCATIONAL_MATERIAL
    ]
    if not material_post_ids:
        return set()

    return set(
        model.objects.filter(
            user=user,
            post_id__in=material_post_ids,
        ).values_list("post_id", flat=True)
    )


def get_saved_driver_zone_post_ids(
    *,
    user,
    posts: Iterable[DriverZonePost],
) -> set[int]:
    return _material_ids_marked_in(DriverZoneSavedEducationalMaterial, user=user, posts=posts)


def get_completed_driver_zone_material_ids(
    *,
    user,
    posts: Iterable[DriverZonePost],
) -> set[int]:
    return _material_ids_marked_in(DriverZoneCompletedEducationalMaterial, user=user, posts=posts)
