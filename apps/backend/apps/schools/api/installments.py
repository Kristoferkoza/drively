from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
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
        CourseInstallment.objects.filter(enrollment=enrollment),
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
    """The instalment schedule for one course (L26-FIN-02).

    Reading the schedule is managing a student, not merely viewing one: every
    row is an amount, and ``CourseInstallment`` is classified ``FINANCIAL``. The
    student card already hides ``totalPrice`` from anyone without the finance
    capability, and the training contract gates at ``students:manage`` for the
    same reason, the price is not part of an instructor's job. With
    ``students:view`` here, the instructor preset could not see the course price
    on the card but could read the whole payment schedule one endpoint over.

    The front desk keeps the feature: it runs the payment schedule even though
    it deliberately has no finance capability.

    A narrower exception lives one gate over: ``build_school_lesson_student_options``
    (``services/lesson_options.py``) exposes each student's *overdue amount*
    alone, not the schedule this view returns, to anyone who can schedule a
    lesson (``lessons:manage``) rather than to whoever can manage the student.
    That is not a copy of this gate, it is the L26-FIN-02 rule doing what it
    says on its own: an overdue instalment warns whoever schedules a lesson,
    and that audience is not always this view's audience.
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
    """Correct or remove one instalment before it is paid (QA-WEB-025).

    The schedule is typed by hand, so a mistyped amount, date or description
    should be fixable where it was made rather than only in the database. Both
    operations refuse once the instalment is paid, see ``update_installment``
    and ``delete_installment`` for why; undo the payment first through
    ``SchoolStudentInstallmentPaymentView.delete``.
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

    L26-FIN-02 added ``post``; QA-WEB-025 adds ``delete`` so the office can
    take back a payment marked by mistake, the only way back the card offered
    used to be the database.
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
