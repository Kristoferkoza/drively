from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.common import get_active_staff_memberships
from ..selectors.students import get_user_course_enrollments
from ..serializers.enrollments.connections import UserConnectionsSerializer


@extend_schema(responses=UserConnectionsSerializer)
class UserConnectionsView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        enrollments = list(get_user_course_enrollments(request.user))
        affiliations = list(get_active_staff_memberships(request.user))

        serializer = UserConnectionsSerializer(
            {
                "studentCourses": enrollments,
                "instructorAffiliations": affiliations,
            }
        )
        return Response(serializer.data)
