from django.db import transaction

from apps.driver_zone.models import (
    DriverZoneCompletedEducationalMaterial,
    DriverZonePost,
)


@transaction.atomic
def complete_educational_material_for_user(
    *,
    user,
    post: DriverZonePost,
) -> DriverZoneCompletedEducationalMaterial:
    completed_material, _created = (
        DriverZoneCompletedEducationalMaterial.objects.get_or_create(
            user=user,
            post=post,
        )
    )
    return completed_material


@transaction.atomic
def remove_completed_educational_material_for_user(*, user, post: DriverZonePost) -> None:
    DriverZoneCompletedEducationalMaterial.objects.filter(
        user=user,
        post=post,
    ).delete()
