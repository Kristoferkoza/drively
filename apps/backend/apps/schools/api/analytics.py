from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.analytics import build_school_analytics
from ..serializers.analytics import SchoolAnalyticsSerializer
from .memberships import get_school_student_membership


class SchoolAnalyticsView(APIView):
    """A dozen numbers the owner actually asks about (L26-AN-05).

    Money appears only for finance roles; the rest is operational and visible to
    anyone who may read the student list.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        payload = build_school_analytics(membership)
        return Response(SchoolAnalyticsSerializer(payload).data)
