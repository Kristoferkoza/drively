from django.db.models import F

from apps.driver_zone.models import DriverZonePost


def increment_driver_zone_post_view(post: DriverZonePost) -> DriverZonePost:
    DriverZonePost.objects.filter(pk=post.pk).update(
        view_count=F("view_count") + 1,
    )
    post.refresh_from_db(fields=("view_count",))
    return post


def increment_driver_zone_post_cta_click(post: DriverZonePost) -> DriverZonePost:
    DriverZonePost.objects.filter(pk=post.pk).update(
        cta_click_count=F("cta_click_count") + 1,
    )
    post.refresh_from_db(fields=("cta_click_count",))
    return post
