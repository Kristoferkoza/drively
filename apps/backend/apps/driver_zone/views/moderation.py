from drf_spectacular.utils import extend_schema
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param
from apps.driver_zone.selectors.posts import (
    get_pending_driver_zone_submission_for_moderation_by_uuid,
    get_pending_driver_zone_submission_page_for_moderation,
)
from apps.driver_zone.selectors.stats import get_driver_zone_moderation_stats
from apps.driver_zone.serializers import (
    DriverZoneModerationStatsSerializer,
    DriverZoneSubmissionModerationSerializer,
)
from apps.driver_zone.services.submissions import moderate_driver_zone_submission

from ..serializers import (
    DriverZoneModerationSubmissionQueueResponseSerializer,
    DriverZoneSubmissionModerationResponseSerializer,
)
from .helpers import (
    serialize_driver_zone_submission_moderation_queue,
    serialize_submission_moderation_result,
)


@extend_schema(responses=DriverZoneModerationStatsSerializer)
class DriverZoneModerationStatsView(APIView):
    permission_classes = (IsAdminUser,)

    def get(self, request):
        serializer = DriverZoneModerationStatsSerializer(get_driver_zone_moderation_stats())
        return Response(serializer.data)


@extend_schema(responses=DriverZoneModerationSubmissionQueueResponseSerializer)
class DriverZoneModerationSubmissionQueueView(APIView):
    permission_classes = (IsAdminUser,)

    def get(self, request):
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request, default=12)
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
    permission_classes = (IsAdminUser,)

    def post(self, request, post_uuid):
        post = get_pending_driver_zone_submission_for_moderation_by_uuid(post_uuid)
        if not post:
            raise NotFound()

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
