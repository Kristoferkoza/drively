from decimal import Decimal

from django.db import transaction
from django.db.models import Avg, Count

from apps.driver_zone.models import DriverZoneEducationalMaterialRating, DriverZonePost


RATING_PRECISION = Decimal("0.01")


def update_material_rating_aggregate(*, post: DriverZonePost) -> None:
    aggregate = DriverZoneEducationalMaterialRating.objects.filter(post=post).aggregate(
        average=Avg("value"),
        count=Count("id"),
    )
    average = aggregate["average"] or 0
    rating_average = Decimal(str(average)).quantize(RATING_PRECISION)

    DriverZonePost.objects.filter(pk=post.pk).update(
        rating_average=rating_average,
        rating_count=aggregate["count"],
    )
    post.rating_average = rating_average
    post.rating_count = aggregate["count"]


@transaction.atomic
def rate_educational_material_for_user(
    *,
    user,
    post: DriverZonePost,
    value: int,
) -> DriverZoneEducationalMaterialRating:
    rating, _ = DriverZoneEducationalMaterialRating.objects.update_or_create(
        user=user,
        post=post,
        defaults={"value": value},
    )
    update_material_rating_aggregate(post=post)
    return rating


@transaction.atomic
def remove_educational_material_rating_for_user(*, user, post: DriverZonePost) -> None:
    DriverZoneEducationalMaterialRating.objects.filter(user=user, post=post).delete()
    update_material_rating_aggregate(post=post)
