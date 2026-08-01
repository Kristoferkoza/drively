from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param
from apps.driver_zone.selectors.posts import get_saved_job_offer_page
from apps.driver_zone.services.job_offers import (
    get_renewable_job_offer_for_user_or_404,
    renew_job_offer,
)
from apps.driver_zone.services.saved_job_offers import (
    remove_saved_job_offer_for_user,
    save_job_offer_for_user,
)

from ..serializers import DriverZonePostListResponseSerializer, DriverZonePostSerializer
from .helpers import (
    get_published_job_offer_or_404,
    serialize_driver_zone_post,
    serialize_driver_zone_posts,
)


@extend_schema(responses=DriverZonePostListResponseSerializer)
class DriverZoneSavedJobOfferListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request, default=12)
        page = get_saved_job_offer_page(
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
class DriverZoneSavedJobOfferView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, post_uuid):
        post = get_published_job_offer_or_404(post_uuid)
        save_job_offer_for_user(user=request.user, post=post)
        return serialize_driver_zone_post(request=request, post=post)

    def delete(self, request, post_uuid):
        post = get_published_job_offer_or_404(post_uuid)
        remove_saved_job_offer_for_user(user=request.user, post=post)
        return Response(status=status.HTTP_204_NO_CONTENT)


@extend_schema(request=None, responses={204: None})
class DriverZoneRenewJobOfferView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, post_uuid):
        post = get_renewable_job_offer_for_user_or_404(
            post_uuid=post_uuid,
            user=request.user,
        )
        renew_job_offer(post=post, actor=request.user)
        return Response(status=status.HTTP_204_NO_CONTENT)
