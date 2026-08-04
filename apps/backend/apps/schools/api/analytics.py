from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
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
    get_school_document_membership,
    get_school_finance_membership,
    get_school_student_membership,
    get_school_vehicle_membership,
)

# The review gate lives with the reviews module rather than in memberships, and
# reusing it keeps this report behind the same door as the reviews page.
from .reviews import get_school_review_membership


@extend_schema(responses=SchoolAnalyticsSerializer)
class SchoolAnalyticsView(APIView):
    """A dozen numbers the owner actually asks about (L26-AN-05).

    Money appears only for finance roles; the rest is operational and visible to
    anyone who may read the student list.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        payload = build_school_analytics(membership)
        return Response(SchoolAnalyticsSerializer(payload).data)


@extend_schema(responses=SchoolFunnelSerializer)
class SchoolFunnelView(APIView):
    """How many people saw this school, opened it, and bought (L26-AN-04).

    Scoped to the membership's school and to nothing else. The owner's ruling of
    2026-07-31 is that a school sees its own funnel without any market
    comparison: with a dozen schools in a city an average is reversible to a
    single competitor, so there is no benchmark to leak in the first place.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        window_days = resolve_window_days(request.query_params.get("dni"))
        payload = build_school_funnel(membership.school, window_days=window_days)
        return Response(SchoolFunnelSerializer(payload).data)


@extend_schema(responses=TrainingFunnelSerializer)
class SchoolTrainingFunnelView(APIView):
    """Inquiry, enrolment, first lesson, state exam - and churn (L26-AN-07).

    The discovery funnel ends where the money arrives; this one starts there and
    follows the school's own students. Same gate as the rest of the analytics
    module, and school-scoped like everything else in it.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        window_days = resolve_training_window_days(request.query_params.get("dni"))
        payload = build_training_funnel(membership.school, window_days=window_days)
        return Response(TrainingFunnelSerializer(payload).data)


@extend_schema(responses=StudentPipelineSerializer)
class SchoolStudentPipelineView(APIView):
    """Where the courses running today are standing, and for how long (L26-AN-10).

    The training funnel above follows a cohort forward. This one is a snapshot:
    of the courses open right now, how many sit at each stage and how many have
    sat there longer than they should. Same school-scoped gate as the rest of the
    analytics module.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        payload = build_student_pipeline(membership.school)
        return Response(StudentPipelineSerializer(payload).data)


@extend_schema(responses=SchoolSlaSerializer)
class SchoolServiceSlaView(APIView):
    """How long the school makes people wait, and how often it is too long.

    L26-AN-10 slice 2/8. Six of the seven waits AN-006 names are measurable from
    timestamps the product already writes; the seventh is reported as
    unmeasurable with its reason rather than dropped. Same school-scoped gate as
    the rest of the analytics module.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        window_days = resolve_sla_window_days(request.query_params.get("dni"))
        payload = build_school_sla(membership.school, window_days=window_days)
        return Response(SchoolSlaSerializer(payload).data)


@extend_schema(responses=ReceivablesAgingSerializer)
class SchoolReceivablesAgingView(APIView):
    """What the school is owed and for how long (L26-AN-10 slice 3/8).

    Gated on `finances:view`, not on the student gate the rest of this module
    uses. Every number here is money, and the analytics gate is deliberately
    wider than the finance one: serving this payload through it would hand
    outstanding balances to anybody who may read the roster.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_finance_membership(request.user, school_uuid)
        payload = build_receivables_aging(membership.school)
        return Response(ReceivablesAgingSerializer(payload).data)


@extend_schema(responses=CapacityPlanSerializer)
class SchoolCapacityPlanView(APIView):
    """Will the school get through its contracted hours, and when (L26-AN-10).

    Slice 5/8. Deliberately a subtraction and a division rather than a model:
    the spec asks for a first version somebody can check by hand, so the
    payload carries the inputs next to the answer.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        weeks = resolve_horizon_weeks(request.query_params.get("tygodnie"))
        payload = build_capacity_plan(membership, weeks=weeks)
        return Response(CapacityPlanSerializer(payload).data)


@extend_schema(responses=ReviewQualitySerializer)
class SchoolReviewQualityView(APIView):
    """How the school's reviews are moving, not just how they stand (L26-AN-10).

    Slice 6/8. The rating distribution and the pending/hidden counts stay on
    the reviews page, where they already are; this adds the trend, the comment
    share and the per-category comparison, and names the two things AN-012 asks
    for that the product does not record.

    Gated on `reviews:view` rather than the student gate the rest of this
    module uses, because that is the gate the reviews module itself carries.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_review_membership(request.user, school_uuid)
        payload = build_review_quality(membership.school)
        return Response(ReviewQualitySerializer(payload).data)


@extend_schema(responses=FleetReportSerializer)
class SchoolFleetReportView(APIView):
    """What the cars did, and which papers are about to expire (L26-AN-10).

    Slice 7/8. Gated on `vehicles:view`, the gate the fleet module already
    carries, rather than the student gate the rest of this module uses.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_vehicle_membership(request.user, school_uuid)
        window_days = resolve_fleet_window_days(request.query_params.get("dni"))
        payload = build_fleet_report(membership.school, window_days=window_days)
        return Response(FleetReportSerializer(payload).data)


@extend_schema(responses=DocumentationReportSerializer)
class SchoolDocumentationReportView(APIView):
    """What paperwork is missing, and whose (L26-AN-10 slice 8/8).

    Section 18 of Dz.U. 2018 poz. 1885 makes the lesson card a legal record, so
    a driven lesson nobody wrote down is the difference between a training
    register that can be filed and one that cannot.

    The per-instructor breakdown AN-015 asks for travels only through this
    school-scoped endpoint. AN-015 forbids a public ranking in the same
    sentence that asks for the breakdown, and keeping it here is how that holds.
    """

    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_document_membership(request.user, school_uuid)
        window_days = resolve_documentation_window_days(request.query_params.get("dni"))
        payload = build_documentation_report(membership.school, window_days=window_days)
        return Response(DocumentationReportSerializer(payload).data)
