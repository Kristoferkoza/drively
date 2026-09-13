from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.installments import get_enrollment_installments
from ..selectors.students import get_school_student_enrollments
from ..serializers.installments import (
    CourseInstallmentCreateSerializer,
    CourseInstallmentSummarySerializer,
)
from ..services.installments import (
    add_installment,
    build_installment_summary,
    delete_installment,
    mark_installment_paid,
    unmark_installment_paid,
    update_installment,
)
from .memberships import get_school_student_management_membership


def _get_enrollment(membership, enrollment_uuid):
    return get_object_or_404(
        get_school_student_enrollments(membership),
        uuid=enrollment_uuid,
    )


def _get_installment(enrollment, installment_uuid):
    return get_object_or_404(
        get_enrollment_installments(enrollment),
        uuid=installment_uuid,
    )


@extend_schema_view(
    get=extend_schema(responses=CourseInstallmentSummarySerializer),
    post=extend_schema(
        request=CourseInstallmentCreateSerializer,
        responses={201: CourseInstallmentSummarySerializer},
    ),
)
class SchoolStudentInstallmentsView(APIView):
    """The instalment schedule for one course.

    ``students:manage``, because every row is an amount and the price is not part of an instructor's job, while the front desk runs the schedule without a finance capability; whoever schedules a lesson sees the overdue amount alone, one gate over.
    """

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = _get_enrollment(membership, enrollment_uuid)
        payload = build_installment_summary(enrollment)
        return Response(CourseInstallmentSummarySerializer(payload).data)

    def post(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = _get_enrollment(membership, enrollment_uuid)

        serializer = CourseInstallmentCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        add_installment(
            enrollment,
            amount=serializer.validated_data["amount"],
            due_on=serializer.validated_data["dueOn"],
            note=serializer.validated_data.get("note", ""),
            created_by=request.user,
        )

        payload = build_installment_summary(enrollment)
        return Response(CourseInstallmentSummarySerializer(payload).data, status=201)


@extend_schema_view(
    patch=extend_schema(
        request=CourseInstallmentCreateSerializer,
        responses={200: CourseInstallmentSummarySerializer},
    ),
    delete=extend_schema(request=None, responses={200: CourseInstallmentSummarySerializer}),
)
class SchoolStudentInstallmentDetailView(APIView):
    """Correct or remove one instalment before it is paid.

    The schedule is typed by hand, and both operations refuse once it is paid: undo the payment first.
    """

    def patch(self, request, school_uuid, enrollment_uuid, installment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = _get_enrollment(membership, enrollment_uuid)
        installment = _get_installment(enrollment, installment_uuid)

        serializer = CourseInstallmentCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        update_installment(
            installment,
            amount=serializer.validated_data["amount"],
            due_on=serializer.validated_data["dueOn"],
            note=serializer.validated_data.get("note", ""),
        )

        payload = build_installment_summary(enrollment)
        return Response(CourseInstallmentSummarySerializer(payload).data)

    def delete(self, request, school_uuid, enrollment_uuid, installment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = _get_enrollment(membership, enrollment_uuid)
        installment = _get_installment(enrollment, installment_uuid)
        delete_installment(installment)

        payload = build_installment_summary(enrollment)
        return Response(CourseInstallmentSummarySerializer(payload).data)


@extend_schema_view(
    post=extend_schema(request=None, responses={200: CourseInstallmentSummarySerializer}),
    delete=extend_schema(request=None, responses={200: CourseInstallmentSummarySerializer}),
)
class SchoolStudentInstallmentPaymentView(APIView):
    """Record, or undo recording, that an agreed instalment was paid.

    ``delete`` exists so the office can take back a payment marked by mistake without the database.
    """

    def post(self, request, school_uuid, enrollment_uuid, installment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = _get_enrollment(membership, enrollment_uuid)
        installment = _get_installment(enrollment, installment_uuid)
        mark_installment_paid(installment)

        payload = build_installment_summary(enrollment)
        return Response(CourseInstallmentSummarySerializer(payload).data)

    def delete(self, request, school_uuid, enrollment_uuid, installment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = _get_enrollment(membership, enrollment_uuid)
        installment = _get_installment(enrollment, installment_uuid)
        unmark_installment_paid(installment)

        payload = build_installment_summary(enrollment)
        return Response(CourseInstallmentSummarySerializer(payload).data)
