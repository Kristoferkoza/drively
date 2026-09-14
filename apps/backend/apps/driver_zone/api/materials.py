from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.query_serializers import read_query
from apps.driver_zone.selectors.posts import (
    get_completed_educational_material_page,
    get_saved_educational_material_page,
)
from apps.driver_zone.services.completed_materials import (
    complete_educational_material_for_user,
    remove_completed_educational_material_for_user,
)
from apps.driver_zone.services.saved_materials import (
    remove_saved_educational_material_for_user,
    save_educational_material_for_user,
)

from ..serializers import DriverZonePostListResponseSerializer, DriverZonePostSerializer
from ..serializers.queries import DriverZonePagedQuerySerializer
from .helpers import (
    get_published_educational_material_or_404,
    serialize_driver_zone_post,
    serialize_driver_zone_posts,
)


@extend_schema(responses=DriverZonePostListResponseSerializer)
class DriverZoneSavedEducationalMaterialListView(APIView):

    def get(self, request):
        query = read_query(DriverZonePagedQuerySerializer, request)
        offset, limit = query["offset"], query["limit"]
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

    def get(self, request):
        query = read_query(DriverZonePagedQuerySerializer, request)
        offset, limit = query["offset"], query["limit"]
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

    def post(self, request, post_uuid):
        post = get_published_educational_material_or_404(post_uuid)
        complete_educational_material_for_user(user=request.user, post=post)
        return serialize_driver_zone_post(request=request, post=post)

    def delete(self, request, post_uuid):
        post = get_published_educational_material_or_404(post_uuid)
        remove_completed_educational_material_for_user(user=request.user, post=post)
        return Response(status=status.HTTP_204_NO_CONTENT)
