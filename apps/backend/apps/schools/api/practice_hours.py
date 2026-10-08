from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.students import get_school_student_enrollments
from ..serializers.practice_hours import (
    CoursePracticeHoursAdditionCreateSerializer,
    CoursePracticeHoursAdditionResultSerializer,
)
from ..services.practice_hours import add_practice_hours
from .memberships import get_school_student_management_membership


@extend_schema(
    request=CoursePracticeHoursAdditionCreateSerializer,
    responses={201: CoursePracticeHoursAdditionResultSerializer},
)
class SchoolStudentPracticeHoursView(APIView):
    """Add practice hours to one course.

    ``students:manage``, the gate of the instalment schedule this may extend.
    """

    def post(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership), uuid=enrollment_uuid
        )
        serializer = CoursePracticeHoursAdditionCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        add_practice_hours(
            enrollment,
            hours=serializer.validated_data["hours"],
            reason=serializer.validated_data["reason"],
            amount=serializer.validated_data.get("amount"),
            due_on=serializer.validated_data.get("dueOn"),
            created_by=request.user,
        )

        enrollment.refresh_from_db(fields=["practice_required", "total_price"])
        payload = {
            "practiceRequired": enrollment.practice_required,
            "totalPrice": enrollment.total_price,
        }
        return Response(CoursePracticeHoursAdditionResultSerializer(payload).data, status=201)
