from ._shared import (
    APIView,
    Response,
    UserConnectionsSerializer,
    get_active_staff_memberships,
    get_user_course_enrollments,
)


class UserConnectionsView(APIView):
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
