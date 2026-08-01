from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.students import get_school_student_enrollments
from ..selectors.theory import get_enrollment_theory_attendance
from ..serializers.theory_schedule import TheoryScheduleSerializer
from ..services.theory_schedule import build_theory_schedule
from .memberships import get_school_student_membership


@extend_schema(responses=TheoryScheduleSerializer)
class SchoolStudentTheoryScheduleView(APIView):
    """The course's theory schedule as a document (L26-TEO-03).

    Art. 27 ust. 1 pkt 2a of the driver licensing act has the school manager
    keep, for every course, a schedule of the theory classes with their dates,
    the place they are held and the start and end hours. The classes and the
    attendance behind this already exist (L26-TEO-01); this is the document
    view over them, per course.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership),
            uuid=enrollment_uuid,
        )
        payload = build_theory_schedule(
            enrollment,
            attendance=get_enrollment_theory_attendance(enrollment),
        )
        return Response(TheoryScheduleSerializer(payload).data)
