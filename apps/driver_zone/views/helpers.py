from rest_framework import status
from rest_framework.exceptions import NotFound
from rest_framework.response import Response

from apps.driver_zone.choices import DriverZonePostKind
from apps.driver_zone.selectors.posts import (
    get_completed_driver_zone_material_ids,
    get_driver_zone_material_rating_values,
    get_published_driver_zone_post_by_uuid,
    get_reported_driver_zone_post_ids,
    get_saved_driver_zone_post_ids,
)
from apps.driver_zone.serializers import (
    DriverZoneModerationQueueResponseSerializer,
    DriverZoneModerationSubmissionQueueResponseSerializer,
    DriverZonePostListResponseSerializer,
    DriverZonePostSerializer,
    DriverZoneSubmissionModerationResponseSerializer,
    DriverZoneUserSubmissionQueueResponseSerializer,
)


def get_driver_zone_post_cta_url(post, target: str = "") -> str:
    if target == "external":
        return post.external_url

    if target == "purchase":
        return post.purchase_url

    if target == "source":
        return post.source_url

    if target == "employer":
        return post.employer_website_url

    if target == "author":
        return post.author_url

    if post.kind == DriverZonePostKind.EDUCATIONAL_MATERIAL:
        return post.purchase_url or post.external_url or post.author_url

    if post.kind == DriverZonePostKind.JOB_OFFER:
        return post.external_url or post.employer_website_url

    return post.source_url or post.external_url


def serialize_driver_zone_posts(*, request, posts, total_count):
    items = list(posts)
    saved_post_ids = get_saved_driver_zone_post_ids(user=request.user, posts=items)
    completed_post_ids = get_completed_driver_zone_material_ids(
        user=request.user,
        posts=items,
    )
    material_rating_values = get_driver_zone_material_rating_values(
        user=request.user,
        posts=items,
    )
    reported_post_ids = get_reported_driver_zone_post_ids(
        user=request.user,
        posts=items,
    )
    serializer = DriverZonePostListResponseSerializer(
        {
            "items": items,
            "totalCount": total_count,
        },
        context={
            "request": request,
            "saved_post_ids": saved_post_ids,
            "completed_post_ids": completed_post_ids,
            "material_rating_values": material_rating_values,
            "reported_post_ids": reported_post_ids,
        },
    )
    return Response(serializer.data)


def serialize_driver_zone_post(*, request, post, response_status=status.HTTP_200_OK):
    saved_post_ids = get_saved_driver_zone_post_ids(user=request.user, posts=[post])
    completed_post_ids = get_completed_driver_zone_material_ids(
        user=request.user,
        posts=[post],
    )
    material_rating_values = get_driver_zone_material_rating_values(
        user=request.user,
        posts=[post],
    )
    reported_post_ids = get_reported_driver_zone_post_ids(
        user=request.user,
        posts=[post],
    )
    serializer = DriverZonePostSerializer(
        post,
        context={
            "request": request,
            "saved_post_ids": saved_post_ids,
            "completed_post_ids": completed_post_ids,
            "material_rating_values": material_rating_values,
            "reported_post_ids": reported_post_ids,
        },
    )
    return Response(serializer.data, status=response_status)


def serialize_driver_zone_moderation_queue(*, posts, total_count):
    serializer = DriverZoneModerationQueueResponseSerializer(
        {
            "items": list(posts),
            "totalCount": total_count,
        }
    )
    return Response(serializer.data)


def serialize_driver_zone_submission_moderation_queue(*, posts, total_count):
    serializer = DriverZoneModerationSubmissionQueueResponseSerializer(
        {
            "items": list(posts),
            "totalCount": total_count,
        }
    )
    return Response(serializer.data)


def serialize_driver_zone_user_submission_queue(*, posts, total_count):
    serializer = DriverZoneUserSubmissionQueueResponseSerializer(
        {
            "items": list(posts),
            "totalCount": total_count,
        }
    )
    return Response(serializer.data)


def serialize_submission_moderation_result(post):
    serializer = DriverZoneSubmissionModerationResponseSerializer(
        {
            "uuid": post.uuid,
            "status": post.status,
            "statusLabel": post.get_status_display(),
            "rejectionReason": post.rejection_reason,
            "rejectionReasonLabel": (
                post.get_rejection_reason_display() if post.rejection_reason else ""
            ),
        }
    )
    return Response(serializer.data)


def get_published_educational_material_or_404(post_uuid):
    post = get_published_driver_zone_post_by_uuid(post_uuid)
    if not post or post.kind != DriverZonePostKind.EDUCATIONAL_MATERIAL:
        raise NotFound()

    return post


def get_published_job_offer_or_404(post_uuid):
    post = get_published_driver_zone_post_by_uuid(post_uuid)
    if not post or post.kind != DriverZonePostKind.JOB_OFFER:
        raise NotFound()

    return post
