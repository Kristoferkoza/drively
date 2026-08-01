from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param
from apps.driver_zone.selectors.posts import (
    get_completed_educational_material_page,
    get_saved_educational_material_page,
)
from apps.driver_zone.serializers import DriverZoneEducationalMaterialRatingSerializer
from apps.driver_zone.services.completed_materials import (
    complete_educational_material_for_user,
    remove_completed_educational_material_for_user,
)
from apps.driver_zone.services.material_ratings import (
    rate_educational_material_for_user,
    remove_educational_material_rating_for_user,
)
from apps.driver_zone.services.saved_materials import (
    remove_saved_educational_material_for_user,
    save_educational_material_for_user,
)

from ..serializers import DriverZonePostListResponseSerializer, DriverZonePostSerializer
from .helpers import (
    get_published_educational_material_or_404,
    serialize_driver_zone_post,
    serialize_driver_zone_posts,
)


@extend_schema(responses=DriverZonePostListResponseSerializer)
class DriverZoneSavedEducationalMaterialListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request, default=12)
        page = get_saved_educational_material_page(
            user=request.user,
            offset=offset,
            limit=limit,
        )
        return serialize_driver_zone_posts(
            request=request,
            posts=page.items,
            total_count=page.total_count,
        )


@extend_schema(request=None, responses={200: DriverZonePostSerializer, 204: None})
class DriverZoneSavedEducationalMaterialView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, post_uuid):
        post = get_published_educational_material_or_404(post_uuid)
        save_educational_material_for_user(user=request.user, post=post)
        return serialize_driver_zone_post(request=request, post=post)

    def delete(self, request, post_uuid):
        post = get_published_educational_material_or_404(post_uuid)
        remove_saved_educational_material_for_user(user=request.user, post=post)
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(responses=DriverZonePostListResponseSerializer)
class DriverZoneCompletedEducationalMaterialListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request, default=12)
        page = get_completed_educational_material_page(
            user=request.user,
            offset=offset,
            limit=limit,
        )
        return serialize_driver_zone_posts(
            request=request,
            posts=page.items,
            total_count=page.total_count,
        )


@extend_schema(request=None, responses={200: DriverZonePostSerializer, 204: None})
class DriverZoneCompletedEducationalMaterialView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, post_uuid):
        post = get_published_educational_material_or_404(post_uuid)
        complete_educational_material_for_user(user=request.user, post=post)
        return serialize_driver_zone_post(request=request, post=post)

    def delete(self, request, post_uuid):
        post = get_published_educational_material_or_404(post_uuid)
        remove_completed_educational_material_for_user(user=request.user, post=post)
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(
    request=DriverZoneEducationalMaterialRatingSerializer,
    responses={200: DriverZonePostSerializer, 204: None},
)
class DriverZoneEducationalMaterialRatingView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, post_uuid):
        post = get_published_educational_material_or_404(post_uuid)
        serializer = DriverZoneEducationalMaterialRatingSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        rate_educational_material_for_user(
            user=request.user,
            post=post,
            value=serializer.validated_data["value"],
        )
        return serialize_driver_zone_post(request=request, post=post)

    def delete(self, request, post_uuid):
        post = get_published_educational_material_or_404(post_uuid)
        remove_educational_material_rating_for_user(user=request.user, post=post)
        return serialize_driver_zone_post(request=request, post=post)
