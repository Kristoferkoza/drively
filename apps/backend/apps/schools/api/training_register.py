from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import CourseEnrollment
from ..serializers.training_register import TrainingRegisterSerializer
from ..services.training_register import build_training_register
from .memberships import get_school_wide_student_management_membership


@extend_schema(responses=TrainingRegisterSerializer)
class SchoolTrainingRegisterView(APIView):
    """The training register, książka ewidencji osób szkolonych.

    Kept by the school rather than by an instructor, so it takes managing students and the reach of the whole school rather than one branch.
    """

    def get(self, request, school_uuid):
        membership = get_school_wide_student_management_membership(request.user, school_uuid)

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
