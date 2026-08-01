from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import CourseClosureReason
from ..permissions import get_role_attributes
from ..presenters.users import get_user_display_name
from ..selectors.students import get_school_student_enrollments
from ..serializers.course_closure import (
    CourseClosureStateSerializer,
    CourseClosureWriteSerializer,
)
from ..services.course_closure import close_course_enrollment
from .memberships import (
    get_school_student_management_membership,
    get_school_student_membership,
)


def _closure_state(enrollment):
    closed_by = enrollment.closed_by
    return {
        "closedAt": enrollment.closed_at,
        "closureReason": enrollment.closure_reason,
        "closureNote": enrollment.closure_note,
        "closedByName": (get_user_display_name(closed_by) if closed_by else ""),
        "closedTheoryHours": enrollment.closed_theory_hours,
        "closedPracticeHours": (
            str(enrollment.closed_practice_hours)
            if enrollment.closed_practice_hours is not None
            else None
        ),
        "reasons": [
            {"value": value, "label": label} for value, label in CourseClosureReason.choices
        ],
    }


@extend_schema_view(
    get=extend_schema(responses=CourseClosureStateSerializer),
    post=extend_schema(
        request=CourseClosureWriteSerializer, responses=CourseClosureStateSerializer
    ),
)
class SchoolStudentCourseClosureView(APIView):
    """Close a course as completed or interrupted (L26-KUR-03).

    Reading the state is part of reading the student's card. Closing is
    reserved for the owner or manager: it is the moment the training register
    entry is written and the 14-day clock towards the starosta starts, and it
    cannot be undone.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership), uuid=enrollment_uuid
        )
        return Response(CourseClosureStateSerializer(_closure_state(enrollment)).data)

    def post(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        attributes = get_role_attributes(membership)
        if not (attributes["is_owner"] or attributes["is_manager"]):
            return Response(
                {"detail": "Kurs zamyka kierownik szkoły."},
                status=403,
            )

        enrollment = get_object_or_404(
            get_school_student_enrollments(membership), uuid=enrollment_uuid
        )
        payload = CourseClosureWriteSerializer(data=request.data)
        payload.is_valid(raise_exception=True)

        closed = close_course_enrollment(
            enrollment,
            reason=payload.validated_data["reason"],
            closed_by=request.user,
            note=payload.validated_data.get("note", ""),
        )
        return Response(CourseClosureStateSerializer(_closure_state(closed)).data, status=201)
