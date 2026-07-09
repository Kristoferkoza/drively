from django.db import transaction

from apps.driver_zone.models import DriverZonePost, DriverZoneSavedEducationalMaterial


@transaction.atomic
def save_educational_material_for_user(
    *,
    user,
    post: DriverZonePost,
) -> DriverZoneSavedEducationalMaterial:
    saved_material, _created = DriverZoneSavedEducationalMaterial.objects.get_or_create(
        user=user,
        post=post,
    )
    return saved_material


@transaction.atomic
def remove_saved_educational_material_for_user(*, user, post: DriverZonePost) -> None:
    DriverZoneSavedEducationalMaterial.objects.filter(user=user, post=post).delete()
