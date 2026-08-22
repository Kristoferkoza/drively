from collections.abc import Iterable

from django.db.models import Count

from apps.driver_zone.choices import DriverZonePostKind
from apps.driver_zone.models import DriverZonePost

from .querysets import published_driver_zone_posts


def attach_author_published_materials_count(posts: Iterable[DriverZonePost]) -> None:
    """Fill `author_published_materials_count` on posts already fetched, in
    at most two queries total instead of one per row (QA-PERF-002).

    An author is identified by `author_id` when the post has one, otherwise by
    the `(author_name, organization_name)` pair a guest contributor is
    recorded under (`DriverZonePostAuthorMixinBase.get_authorPublishedMaterialsCount`
    mirrors the same split). Same idiom as `attach_taken_seats` in course
    offers: attached after the page is sliced, so cost is bound to the page
    shown, not every post a filter matched.
    """
    materials = [post for post in posts if post.kind == DriverZonePostKind.EDUCATIONAL_MATERIAL]
    if not materials:
        return

    for post in materials:
        post.author_published_materials_count = 0

    published_materials = published_driver_zone_posts().filter(
        kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
    )

    author_ids = {post.author_id for post in materials if post.author_id}
    if author_ids:
        counts_by_author_id = dict(
            published_materials.filter(author_id__in=author_ids)
            .values_list("author_id")
            .annotate(total=Count("id"))
        )
        for post in materials:
            if post.author_id:
                post.author_published_materials_count = counts_by_author_id.get(post.author_id, 0)

    guest_author_names = {
        post.author_name for post in materials if not post.author_id and post.author_name
    }
    if guest_author_names:
        counts_by_guest_key = {
            (author_name, organization_name): total
            for author_name, organization_name, total in published_materials.filter(
                author_id__isnull=True,
                author_name__in=guest_author_names,
            )
            .values_list("author_name", "organization_name")
            .annotate(total=Count("id"))
        }
        for post in materials:
            if not post.author_id and post.author_name:
                post.author_published_materials_count = counts_by_guest_key.get(
                    (post.author_name, post.organization_name), 0
                )
