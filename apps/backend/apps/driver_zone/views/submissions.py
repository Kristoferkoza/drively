from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param
from apps.driver_zone.selectors.posts import get_user_driver_zone_submission_page
from apps.driver_zone.serializers import (
    DriverZoneEducationalMaterialSubmissionSerializer,
    DriverZoneJobOfferSubmissionSerializer,
)
from apps.driver_zone.services.submissions import (
    create_educational_material_submission,
    create_job_offer_submission,
)

from ..serializers import DriverZonePostSerializer, DriverZoneUserSubmissionQueueResponseSerializer
from .helpers import (
    serialize_driver_zone_post,
    serialize_driver_zone_user_submission_queue,
)


@extend_schema(
    request=DriverZoneEducationalMaterialSubmissionSerializer,
    responses={201: DriverZonePostSerializer},
)
class DriverZoneEducationalMaterialSubmissionView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        serializer = DriverZoneEducationalMaterialSubmissionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        post = create_educational_material_submission(
            author=request.user,
            data=serializer.validated_data,
        )

        return serialize_driver_zone_post(
            request=request,
            post=post,
            response_status=status.HTTP_201_CREATED,
        )


@extend_schema(
    request=DriverZoneJobOfferSubmissionSerializer,
    responses={201: DriverZonePostSerializer},
)
class DriverZoneJobOfferSubmissionView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        serializer = DriverZoneJobOfferSubmissionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        post = create_job_offer_submission(
            author=request.user,
            data=serializer.validated_data,
        )

        return serialize_driver_zone_post(
            request=request,
            post=post,
            response_status=status.HTTP_201_CREATED,
        )


@extend_schema(responses=DriverZoneUserSubmissionQueueResponseSerializer)
class DriverZoneMySubmissionListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request, default=12)
        page = get_user_driver_zone_submission_page(
            user=request.user,
            offset=offset,
            limit=limit,
        )
        return serialize_driver_zone_user_submission_queue(
            posts=page.items,
            total_count=page.total_count,
        )
