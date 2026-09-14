from rest_framework import status
from rest_framework.exceptions import NotFound
from rest_framework.response import Response

from apps.driver_zone.choices import DriverZonePostKind
from apps.driver_zone.selectors.posts import (
    attach_author_published_materials_count,
    get_completed_driver_zone_material_ids,
    get_published_driver_zone_post_by_uuid,
    get_saved_driver_zone_post_ids,
)
from apps.driver_zone.serializers import (
    DriverZoneModerationSubmissionQueueResponseSerializer,
    DriverZonePostListResponseSerializer,
    DriverZonePostSerializer,
    DriverZoneSubmissionModerationResponseSerializer,
)
from apps.payments.entitlements import get_active_entitlement_codes


def _build_post_serializer_context(request, posts):
    items = list(posts) if not isinstance(posts, list) else posts
    return {
        "request": request,
        "user_entitlement_codes": get_active_entitlement_codes(request.user),
        "saved_post_ids": get_saved_driver_zone_post_ids(user=request.user, posts=items),
        "completed_post_ids": get_completed_driver_zone_material_ids(
            user=request.user,
            posts=items,
        ),
    }


def serialize_driver_zone_posts(*, request, posts, total_count):
    items = list(posts)
    attach_author_published_materials_count(items)
    serializer = DriverZonePostListResponseSerializer(
        {
            "items": items,
            "totalCount": total_count,
        },
        context=_build_post_serializer_context(request, items),
    )
    return Response(serializer.data)


def serialize_driver_zone_post(*, request, post, response_status=status.HTTP_200_OK):
    serializer = DriverZonePostSerializer(
        post,
        context=_build_post_serializer_context(request, [post]),
    )
    return Response(serializer.data, status=response_status)


def serialize_driver_zone_submission_moderation_queue(*, posts, total_count):
    items = list(posts)
    attach_author_published_materials_count(items)
    serializer = DriverZoneModerationSubmissionQueueResponseSerializer(
        {
            "items": items,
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
        raise NotFound(code="post_not_found")

    return post
