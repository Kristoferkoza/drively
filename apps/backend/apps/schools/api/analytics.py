from drf_spectacular.utils import extend_schema
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.analytics import build_school_analytics
from ..selectors.capacity_planning import (
    build_capacity_plan,
    resolve_horizon_weeks,
)
from ..selectors.documentation_report import (
    build_documentation_report,
    resolve_window_days as resolve_documentation_window_days,
)
from ..selectors.fleet_report import (
    build_fleet_report,
    resolve_window_days as resolve_fleet_window_days,
)
from ..selectors.funnel_report import build_school_funnel, resolve_window_days
from ..selectors.receivables_aging import build_receivables_aging
from ..selectors.review_quality import build_review_quality
from ..selectors.service_sla import (
    build_school_sla,
    resolve_window_days as resolve_sla_window_days,
)
from ..selectors.student_pipeline import build_student_pipeline
from ..selectors.training_funnel import (
    build_training_funnel,
    resolve_window_days as resolve_training_window_days,
)
from ..serializers.analytics import SchoolAnalyticsSerializer
from ..serializers.capacity_planning import CapacityPlanSerializer
from ..serializers.documentation_report import DocumentationReportSerializer
from ..serializers.fleet_report import FleetReportSerializer
from ..serializers.funnel_report import SchoolFunnelSerializer
from ..serializers.receivables_aging import ReceivablesAgingSerializer
from ..serializers.review_quality import ReviewQualitySerializer
from ..serializers.service_sla import SchoolSlaSerializer
from ..serializers.student_pipeline import StudentPipelineSerializer
from ..serializers.training_funnel import TrainingFunnelSerializer
from .memberships import (
    get_school_analytics_membership,
    get_school_document_membership,
    get_school_finance_membership,
    get_school_funnel_membership,
    get_school_vehicle_membership,
)

# The review gate lives with the reviews module rather than in memberships, and
# reusing it keeps this report behind the same door as the reviews page.
from .reviews import get_school_review_membership


@extend_schema(responses=SchoolAnalyticsSerializer)
class SchoolAnalyticsView(APIView):
    """A dozen numbers the owner actually asks about.

    Not gated on `students:view`, which for an instructor means "only mine" and cannot open an aggregate over the whole roster.
    """

    def get(self, request, school_uuid):
        membership = get_school_analytics_membership(request.user, school_uuid)
        payload = build_school_analytics(membership)
        return Response(SchoolAnalyticsSerializer(payload).data)


@extend_schema(responses=SchoolFunnelSerializer)
class SchoolFunnelView(APIView):
    """How many people saw this school, opened it, and bought.

    No market comparison by decision: with a dozen schools in a city an average is reversible to one competitor.
    """

    def get(self, request, school_uuid):
        membership = get_school_funnel_membership(request.user, school_uuid)
        window_days = resolve_window_days(request.query_params.get("dni"))
        payload = build_school_funnel(membership.school, window_days=window_days)
        return Response(SchoolFunnelSerializer(payload).data)


@extend_schema(responses=TrainingFunnelSerializer)
class SchoolTrainingFunnelView(APIView):
    """Inquiry, enrolment, first lesson, state exam - and churn.

    The discovery funnel ends where the money arrives; this one starts there.
    """

    def get(self, request, school_uuid):
        membership = get_school_analytics_membership(request.user, school_uuid)
        window_days = resolve_training_window_days(request.query_params.get("dni"))
        payload = build_training_funnel(membership, window_days=window_days)
        return Response(TrainingFunnelSerializer(payload).data)


@extend_schema(responses=StudentPipelineSerializer)
class SchoolStudentPipelineView(APIView):
    """Where the courses running today are standing, and for how long.

    A snapshot of the open courses, where the funnel above follows a cohort forward.
    """

    def get(self, request, school_uuid):
        membership = get_school_analytics_membership(request.user, school_uuid)
        payload = build_student_pipeline(membership)
        return Response(StudentPipelineSerializer(payload).data)


@extend_schema(responses=SchoolSlaSerializer)
class SchoolServiceSlaView(APIView):
    """How long the school makes people wait, and how often it is too long.

    The seventh wait is reported as unmeasurable with its reason rather than dropped.
    """

    def get(self, request, school_uuid):
        membership = get_school_analytics_membership(request.user, school_uuid)
        window_days = resolve_sla_window_days(request.query_params.get("dni"))
        payload = build_school_sla(membership, window_days=window_days)
        return Response(SchoolSlaSerializer(payload).data)


@extend_schema(responses=ReceivablesAgingSerializer)
class SchoolReceivablesAgingView(APIView):
    """What the school is owed and for how long.

    On `finances:view` alone, because the module's wider gate would hand balances to a reviews-only role.
    """

    def get(self, request, school_uuid):
        membership = get_school_finance_membership(request.user, school_uuid)
        payload = build_receivables_aging(membership)
        return Response(ReceivablesAgingSerializer(payload).data)


@extend_schema(responses=CapacityPlanSerializer)
class SchoolCapacityPlanView(APIView):
    """Will the school get through its contracted hours, and when.

    A subtraction and a division rather than a model, with the inputs beside the answer.
    """

    def get(self, request, school_uuid):
        membership = get_school_analytics_membership(request.user, school_uuid)
        weeks = resolve_horizon_weeks(request.query_params.get("tygodnie"))
        payload = build_capacity_plan(membership, weeks=weeks)
        return Response(CapacityPlanSerializer(payload).data)


@extend_schema(responses=ReviewQualitySerializer)
class SchoolReviewQualityView(APIView):
    """How the school's reviews are moving, not just how they stand.

    On `reviews:view` alone, which is the gate the reviews module itself carries.
    """

    def get(self, request, school_uuid):
        membership = get_school_review_membership(request.user, school_uuid)
        payload = build_review_quality(membership.school)
        return Response(ReviewQualitySerializer(payload).data)


@extend_schema(responses=FleetReportSerializer)
class SchoolFleetReportView(APIView):
    """What the cars did, and which papers are about to expire.

    On `vehicles:view`, the gate the fleet module already carries.
    """

    def get(self, request, school_uuid):
        membership = get_school_vehicle_membership(request.user, school_uuid)
        window_days = resolve_fleet_window_days(request.query_params.get("dni"))
        payload = build_fleet_report(membership.school, window_days=window_days)
        return Response(FleetReportSerializer(payload).data)


@extend_schema(responses=DocumentationReportSerializer)
class SchoolDocumentationReportView(APIView):
    """What paperwork is missing, and whose.

    The per-instructor breakdown travels only through this endpoint, because the spec forbids a public ranking in the sentence that asks for it.
    """

    def get(self, request, school_uuid):
        membership = get_school_document_membership(request.user, school_uuid)
        window_days = resolve_documentation_window_days(request.query_params.get("dni"))
        payload = build_documentation_report(membership, window_days=window_days)
        return Response(DocumentationReportSerializer(payload).data)
