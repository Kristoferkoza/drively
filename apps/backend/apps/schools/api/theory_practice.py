from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.students import get_school_student_enrollments
from ..selectors.theory_practice import build_theory_practice_signal
from ..serializers.theory_practice import TheoryPracticeSignalSerializer
from .memberships import get_school_student_membership


@extend_schema(responses=TheoryPracticeSignalSerializer)
class SchoolStudentTheoryPracticeView(APIView):
    """The student's theory practice, as a signal for the school (L26-TEO-02).

    The theory account is global; the permission is not. Staff reach it only
    through an enrollment they may already see, so one school cannot read a
    person's practice because another school trains them.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership),
            uuid=enrollment_uuid,
        )
        payload = build_theory_practice_signal(enrollment)
        return Response(TheoryPracticeSignalSerializer(payload).data)
