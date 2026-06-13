from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.driver_zone.selectors.career_goals import (
    get_active_driver_zone_career_goals,
)
from apps.driver_zone.selectors.exam_mistakes import (
    get_active_driver_zone_exam_mistakes,
)
from apps.driver_zone.selectors.glossary import get_active_driver_zone_glossary_terms
from apps.driver_zone.selectors.posts import get_driver_zone_filter_options
from apps.driver_zone.serializers import (
    DriverZoneCareerGoalListSerializer,
    DriverZoneExamMistakeListSerializer,
    DriverZoneGlossaryTermListSerializer,
    DriverZonePostFilterOptionsSerializer,
    DriverZonePostKindListSerializer,
    DriverZoneSubmissionLimitStatusListSerializer,
    get_driver_zone_kind_payload,
)
from apps.driver_zone.services.publication import get_submission_limit_statuses


class DriverZoneCareerGoalListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        serializer = DriverZoneCareerGoalListSerializer(
            {"items": get_active_driver_zone_career_goals()},
        )
        return Response(serializer.data)


class DriverZoneExamMistakeListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        serializer = DriverZoneExamMistakeListSerializer(
            {"items": get_active_driver_zone_exam_mistakes()},
        )
        return Response(serializer.data)


class DriverZoneGlossaryTermListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        serializer = DriverZoneGlossaryTermListSerializer(
            {"items": get_active_driver_zone_glossary_terms()},
        )
        return Response(serializer.data)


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


class DriverZoneSubmissionLimitStatusView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        serializer = DriverZoneSubmissionLimitStatusListSerializer(
            {"items": get_submission_limit_statuses(author=request.user)},
        )
        return Response(serializer.data)
