from django.db import transaction

from apps.driver_zone.models import DriverZonePost, DriverZoneSavedJobOffer


@transaction.atomic
def save_job_offer_for_user(*, user, post: DriverZonePost) -> DriverZoneSavedJobOffer:
    saved_job_offer, _created = DriverZoneSavedJobOffer.objects.get_or_create(
        user=user,
        post=post,
    )
    return saved_job_offer


@transaction.atomic
def remove_saved_job_offer_for_user(*, user, post: DriverZonePost) -> None:
    DriverZoneSavedJobOffer.objects.filter(user=user, post=post).delete()
