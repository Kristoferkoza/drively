from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.driver_zone.selectors.posts import (
    get_completed_driver_zone_material_ids,
    get_driver_zone_material_rating_values,
    get_reported_driver_zone_post_ids,
    get_saved_driver_zone_post_ids,
)
from apps.driver_zone.selectors.recommendations import get_driver_zone_recommendations
from apps.driver_zone.serializers import DriverZoneRecommendationsResponseSerializer


@extend_schema(responses=DriverZoneRecommendationsResponseSerializer)
class DriverZoneRecommendationListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        recommendations = get_driver_zone_recommendations(user=request.user)
        posts = [post for section in recommendations.sections for post in section.items]
        serializer = DriverZoneRecommendationsResponseSerializer(
            recommendations,
            context={
                "request": request,
                "saved_post_ids": get_saved_driver_zone_post_ids(
                    user=request.user,
                    posts=posts,
                ),
                "completed_post_ids": get_completed_driver_zone_material_ids(
                    user=request.user,
                    posts=posts,
                ),
                "material_rating_values": get_driver_zone_material_rating_values(
                    user=request.user,
                    posts=posts,
                ),
                "reported_post_ids": get_reported_driver_zone_post_ids(
                    user=request.user,
                    posts=posts,
                ),
            },
        )
        return Response(serializer.data)
