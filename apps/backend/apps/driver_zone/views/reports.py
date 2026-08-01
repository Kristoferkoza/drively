from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param
from apps.driver_zone.selectors.posts import (
    get_published_driver_zone_post_by_uuid,
    get_reported_driver_zone_post_for_moderation_by_uuid,
    get_reported_driver_zone_post_page_for_moderation,
)
from apps.driver_zone.serializers import (
    DriverZoneContentReportResponseSerializer,
    DriverZoneContentReportSerializer,
    DriverZoneModerationResolveSerializer,
)
from apps.driver_zone.services.content_reports import (
    report_driver_zone_post,
    resolve_driver_zone_post_reports,
)

from ..serializers import (
    DriverZoneModerationQueueResponseSerializer,
    DriverZonePostSerializer,
)
from .helpers import serialize_driver_zone_moderation_queue


@extend_schema(
    request=DriverZoneContentReportSerializer,
    responses={201: DriverZoneContentReportResponseSerializer},
)
class DriverZoneContentReportView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, post_uuid):
        post = get_published_driver_zone_post_by_uuid(post_uuid)
        if not post:
            raise NotFound()

        serializer = DriverZoneContentReportSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = report_driver_zone_post(
            user=request.user,
            post=post,
            reason=serializer.validated_data["reason"],
            note=serializer.validated_data.get("note", ""),
        )
        response_serializer = DriverZoneContentReportResponseSerializer(
            {
                "isReportedByMe": True,
                "reportCount": result.report_count,
                "wasAutoHidden": result.was_auto_hidden,
            }
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(responses=DriverZoneModerationQueueResponseSerializer)
class DriverZoneModerationReportQueueView(APIView):
    permission_classes = (IsAdminUser,)

    def get(self, request):
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request, default=12)
        page = get_reported_driver_zone_post_page_for_moderation(
            offset=offset,
            limit=limit,
        )
        return serialize_driver_zone_moderation_queue(
            posts=page.items,
            total_count=page.total_count,
        )


@extend_schema(
    request=DriverZoneModerationResolveSerializer,
    responses=DriverZonePostSerializer,
)
class DriverZoneModerationResolveReportsView(APIView):
    permission_classes = (IsAdminUser,)

    def post(self, request, post_uuid):
        post = get_reported_driver_zone_post_for_moderation_by_uuid(post_uuid)
        if not post:
            raise NotFound()

        serializer = DriverZoneModerationResolveSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = resolve_driver_zone_post_reports(
            moderator=request.user,
            post=post,
            action=serializer.validated_data["action"],
            note=serializer.validated_data.get("note", ""),
        )

        return Response(
            {
                "uuid": str(result.post.uuid),
                "status": result.post.status,
                "statusLabel": result.post.get_status_display(),
                "resolvedCount": result.resolved_count,
            }
        )
