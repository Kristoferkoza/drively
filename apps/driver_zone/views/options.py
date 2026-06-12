from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.driver_zone.selectors.posts import get_driver_zone_filter_options
from apps.driver_zone.serializers import (
    DriverZonePostFilterOptionsSerializer,
    DriverZonePostKindListSerializer,
    get_driver_zone_kind_payload,
)


class DriverZonePostKindListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        serializer = DriverZonePostKindListSerializer(
            {"items": get_driver_zone_kind_payload()}
        )
        return Response(serializer.data)


class DriverZonePostFilterOptionsView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        serializer = DriverZonePostFilterOptionsSerializer(
            get_driver_zone_filter_options(kind=request.query_params.get("kind"))
        )
        return Response(serializer.data)
