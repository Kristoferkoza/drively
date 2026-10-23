from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import NotFound
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.query_serializers import read_query
from apps.driver_zone.permissions import IsDriverZoneModerator
from apps.driver_zone.selectors.posts import (
    attach_author_published_materials_count,
    get_pending_driver_zone_submission_for_moderation_by_uuid,
    get_pending_driver_zone_submission_page_for_moderation,
)
from apps.driver_zone.selectors.stats import get_driver_zone_moderation_stats
from apps.driver_zone.serializers import (
    DriverZoneDraftRevisionSerializer,
    DriverZoneModerationStatsSerializer,
    DriverZoneModerationSubmissionSerializer,
    DriverZoneSubmissionModerationSerializer,
)
from apps.driver_zone.services.editorial_revisions import (
    EDITABLE_STATUSES,
    revise_driver_zone_draft,
)
from apps.driver_zone.services.submissions import moderate_driver_zone_submission

from ..serializers import (
    DriverZoneModerationSubmissionQueueResponseSerializer,
    DriverZoneSubmissionModerationResponseSerializer,
)
from ..serializers.queries import DriverZonePagedQuerySerializer
from .helpers import (
    serialize_driver_zone_submission_moderation_queue,
    serialize_submission_moderation_result,
)


@extend_schema(responses=DriverZoneModerationStatsSerializer)
class DriverZoneModerationStatsView(APIView):
    permission_classes = (IsDriverZoneModerator,)

    def get(self, request):
        serializer = DriverZoneModerationStatsSerializer(get_driver_zone_moderation_stats())
        return Response(serializer.data)


@extend_schema(responses=DriverZoneModerationSubmissionQueueResponseSerializer)
class DriverZoneModerationSubmissionQueueView(APIView):
    permission_classes = (IsDriverZoneModerator,)

    def get(self, request):
        query = read_query(DriverZonePagedQuerySerializer, request)
        offset, limit = query["offset"], query["limit"]
        page = get_pending_driver_zone_submission_page_for_moderation(
            offset=offset,
            limit=limit,
        )
        return serialize_driver_zone_submission_moderation_queue(
            posts=page.items,
            total_count=page.total_count,
        )


@extend_schema(
    request=DriverZoneSubmissionModerationSerializer,
    responses=DriverZoneSubmissionModerationResponseSerializer,
)
class DriverZoneModerationResolveSubmissionView(APIView):
    permission_classes = (IsDriverZoneModerator,)

    def post(self, request, post_uuid):
        post = get_pending_driver_zone_submission_for_moderation_by_uuid(post_uuid)
        if not post:
            raise NotFound(code="submission_not_found")

        serializer = DriverZoneSubmissionModerationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = moderate_driver_zone_submission(
            moderator=request.user,
            post=post,
            action=serializer.validated_data["action"],
            rejection_reason=serializer.validated_data.get("rejection_reason", ""),
            note=serializer.validated_data.get("note", ""),
        )
        return serialize_submission_moderation_result(result)


@extend_schema(
    request=DriverZoneDraftRevisionSerializer,
    responses=DriverZoneModerationSubmissionSerializer,
)
class DriverZoneModerationReviseSubmissionView(APIView):
    """Correcting a draft in place before it is published.

    "Request changes" hands the entry back to an author who, for the source watcher, has no account and never reads it, so a draft needing one comma had to be rejected.
    """

    permission_classes = (IsDriverZoneModerator,)

    def patch(self, request, post_uuid):
        post = get_pending_driver_zone_submission_for_moderation_by_uuid(post_uuid)
        if not post or post.status not in EDITABLE_STATUSES:
            raise NotFound(code="submission_not_found")

        serializer = DriverZoneDraftRevisionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = dict(serializer.validated_data)
        note = data.pop("note", "")

        revised = revise_driver_zone_draft(
            moderator=request.user,
            post=post,
            data=data,
            note=note,
        )
        attach_author_published_materials_count([revised])
        return Response(DriverZoneModerationSubmissionSerializer(revised).data)
