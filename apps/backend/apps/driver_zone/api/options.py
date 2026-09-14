from drf_spectacular.utils import extend_schema
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.query_serializers import read_query
from apps.common.throttling import AtomicScopedRateThrottle
from apps.driver_zone.constants import PUBLIC_CONTENT_THROTTLE_SCOPE
from apps.driver_zone.selectors.exam_mistakes import (
    get_active_driver_zone_exam_mistakes,
)
from apps.driver_zone.selectors.glossary import get_active_driver_zone_glossary_terms
from apps.driver_zone.selectors.posts import get_driver_zone_filter_options
from apps.driver_zone.serializers import (
    DriverZoneExamMistakeListSerializer,
    DriverZoneGlossaryTermListSerializer,
    DriverZonePostFilterOptionsSerializer,
    DriverZonePostKindListSerializer,
    get_driver_zone_kind_payload,
)
from apps.driver_zone.serializers.queries import DriverZoneFilterOptionsQuerySerializer


@extend_schema(responses=DriverZoneExamMistakeListSerializer)
class DriverZoneExamMistakeListView(APIView):
    # Public: these are the mistakes examiners record most often,
    # editorial content rather than anything about the reader.
    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = PUBLIC_CONTENT_THROTTLE_SCOPE

    def get(self, request):
        serializer = DriverZoneExamMistakeListSerializer(
            {"items": get_active_driver_zone_exam_mistakes()},
        )
        return Response(serializer.data)


@extend_schema(responses=DriverZoneGlossaryTermListSerializer)
class DriverZoneGlossaryTermListView(APIView):
    # Public: a definition reads the same for everyone.
    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = PUBLIC_CONTENT_THROTTLE_SCOPE

    def get(self, request):
        serializer = DriverZoneGlossaryTermListSerializer(
            {"items": get_active_driver_zone_glossary_terms()},
        )
        return Response(serializer.data)


@extend_schema(responses=DriverZonePostKindListSerializer)
class DriverZonePostKindListView(APIView):

    def get(self, request):
        serializer = DriverZonePostKindListSerializer({"items": get_driver_zone_kind_payload()})
        return Response(serializer.data)


@extend_schema(responses=DriverZonePostFilterOptionsSerializer)
class DriverZonePostFilterOptionsView(APIView):
    # Public: the filters above a public listing are
    # part of the listing. Behind a login they would render as controls that
    # cannot be applied.
    permission_classes = (AllowAny,)
    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = PUBLIC_CONTENT_THROTTLE_SCOPE

    def get(self, request):
        serializer = DriverZonePostFilterOptionsSerializer(
            get_driver_zone_filter_options(
                kind=read_query(DriverZoneFilterOptionsQuerySerializer, request).get("kind")
            )
        )
        return Response(serializer.data)
