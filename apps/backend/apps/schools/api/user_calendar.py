from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..serializers.user_calendar import (
    UserCalendarRangeQuerySerializer,
    UserCalendarRangeResponseSerializer,
)
from ..services.user_calendar import build_user_calendar_range


@extend_schema(responses=UserCalendarRangeResponseSerializer)
class UserCalendarRangeView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        query_serializer = UserCalendarRangeQuerySerializer(data=request.query_params)
        query_serializer.is_valid(raise_exception=True)
        query = query_serializer.validated_data
        payload = build_user_calendar_range(
            user=request.user,
            date_from=query["dateFrom"],
            date_to=query["dateTo"],
        )
        response_serializer = UserCalendarRangeResponseSerializer(payload)
        return Response(response_serializer.data)
