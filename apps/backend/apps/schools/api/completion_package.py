from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.students import get_school_student_enrollments
from ..serializers.completion_package import CompletionPackageSerializer
from ..services.completion_package import build_completion_package
from .memberships import get_school_student_membership


@extend_schema(responses=CompletionPackageSerializer)
class SchoolStudentCompletionPackageView(APIView):
    """What the school hands over when a course ends (L26-DOC-06).

    Every entry carries its own permission and its own inclusion rule, decided
    here rather than in the panel: the package must not reveal financial data to
    someone whose access is limited to lesson records, and a document that
    cannot be issued yet has to say why instead of quietly disappearing.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership),
            uuid=enrollment_uuid,
        )
        payload = build_completion_package(enrollment, membership)
        return Response(CompletionPackageSerializer(payload).data)
