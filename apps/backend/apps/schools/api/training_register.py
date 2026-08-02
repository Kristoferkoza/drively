from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import CourseEnrollment
from ..serializers.training_register import TrainingRegisterSerializer
from ..services.training_register import build_training_register
from .memberships import get_school_student_management_membership


@extend_schema(responses=TrainingRegisterSerializer)
class SchoolTrainingRegisterView(APIView):
    """The training register — książka ewidencji osób szkolonych (L26-DOC-08).

    Kept by the school, not by an instructor: the register covers everyone the
    school trains, so it needs the capability to manage students rather than the
    scoped view an instructor has over their own group (L26-KUR-01).
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)

        raw_year = request.query_params.get("rok")
        year = int(raw_year) if raw_year and raw_year.isdigit() else None

        enrollments = (
            CourseEnrollment.objects.filter(school=membership.school)
            .select_related("user", "assigned_instructor__user", "requirement_status")
            .order_by("started_at", "created_at", "id")
        )
        payload = build_training_register(
            membership.school,
            enrollments=enrollments,
            year=year,
        )
        return Response(TrainingRegisterSerializer(payload).data)
