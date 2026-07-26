from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import CourseInstallment
from ..selectors.students import get_school_student_enrollments
from ..serializers.installments import (
    CourseInstallmentCreateSerializer,
    CourseInstallmentSummarySerializer,
)
from ..services.installments import (
    add_installment,
    build_installment_summary,
    mark_installment_paid,
)
from .memberships import (
    get_school_student_management_membership,
    get_school_student_membership,
)


class SchoolStudentInstallmentsView(APIView):
    """The instalment schedule for one course (L26-FIN-02).

    Reading it is part of reading a student's paperwork; agreeing to a new
    instalment or recording a payment is managing them.
    """

    permission_classes = (IsAuthenticated,)

    def _enrollment(self, membership, enrollment_uuid):
        return get_object_or_404(
            get_school_student_enrollments(membership),
            uuid=enrollment_uuid,
        )

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        enrollment = self._enrollment(membership, enrollment_uuid)
        payload = build_installment_summary(enrollment)
        return Response(CourseInstallmentSummarySerializer(payload).data)

    def post(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = self._enrollment(membership, enrollment_uuid)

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


class SchoolStudentInstallmentPaymentView(APIView):
    """Record that an agreed instalment was actually paid (L26-FIN-02)."""

    permission_classes = (IsAuthenticated,)

    def post(self, request, school_uuid, enrollment_uuid, installment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership),
            uuid=enrollment_uuid,
        )
        installment = get_object_or_404(
            CourseInstallment.objects.filter(enrollment=enrollment),
            uuid=installment_uuid,
        )
        mark_installment_paid(installment)

        payload = build_installment_summary(enrollment)
        return Response(CourseInstallmentSummarySerializer(payload).data)
