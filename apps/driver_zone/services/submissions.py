from django.db import transaction
from django.utils.text import slugify

from apps.driver_zone.choices import DriverZonePostKind, DriverZonePostStatus
from apps.driver_zone.models import DriverZonePost, DriverZoneTag
from apps.driver_zone.services.publication import validate_publication_cooldown


def _normalize_tag_slug(value: str) -> str:
    return slugify(value.strip())


def get_submission_tags(tag_values: list[str]) -> list[DriverZoneTag]:
    slugs = [_normalize_tag_slug(value) for value in tag_values if value.strip()]
    if not slugs:
        return []

    return list(DriverZoneTag.objects.filter(slug__in=slugs))


@transaction.atomic
def create_educational_material_submission(*, author, data: dict) -> DriverZonePost:
    validate_publication_cooldown(author=author)

    tags = get_submission_tags(data.get("tags", []))
    post = DriverZonePost.objects.create(
        kind=DriverZonePostKind.EDUCATIONAL_MATERIAL,
        status=DriverZonePostStatus.PENDING,
        title=data["title"],
        excerpt=data["excerpt"],
        content=data["content"],
        author=author,
        author_name=data.get("author_name", ""),
        organization_name=data.get("organization_name", ""),
        external_url=data.get("external_url", ""),
        city=data.get("city", ""),
        license_category=data.get("license_category", ""),
    )

    if tags:
        post.tags.set(tags)

    return post


@transaction.atomic
def create_job_offer_submission(*, author, data: dict) -> DriverZonePost:
    validate_publication_cooldown(author=author)

    tags = get_submission_tags(data.get("tags", []))
    post = DriverZonePost.objects.create(
        kind=DriverZonePostKind.JOB_OFFER,
        status=DriverZonePostStatus.PENDING,
        title=data["title"],
        excerpt=data["excerpt"],
        content=data["content"],
        author=author,
        organization_name=data["organization_name"],
        external_url=data["external_url"],
        city=data["city"],
        license_category=data["license_category"],
    )

    if tags:
        post.tags.set(tags)

    return post
