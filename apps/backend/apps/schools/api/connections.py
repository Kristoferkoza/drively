from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.common import get_active_staff_memberships, get_pending_join_requests
from ..selectors.students import get_user_course_enrollments
from ..serializers.enrollments.connections import UserConnectionsSerializer


@extend_schema(responses=UserConnectionsSerializer)
class UserConnectionsView(APIView):

    def get(self, request):
        enrollments = list(get_user_course_enrollments(request.user))
        affiliations = get_active_staff_memberships(request.user)
        pending_join_requests = get_pending_join_requests(request.user)

        serializer = UserConnectionsSerializer(
            {
                "studentCourses": enrollments,
                "instructorAffiliations": affiliations,
                "pendingJoinRequests": pending_join_requests,
            }
        )
        return Response(serializer.data)
