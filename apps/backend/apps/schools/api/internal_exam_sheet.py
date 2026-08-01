from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import CourseExam
from ..presenters.users import get_user_display_name
from ..selectors.students import get_school_student_enrollments
from ..serializers.internal_exam_sheet import InternalExamSheetSerializer
from ..services.internal_exam_sheet import (
    sign_exam_sheet_as_examiner,
    sign_exam_sheet_as_student,
)
from .memberships import (
    get_school_exam_management_membership,
    get_school_student_membership,
)


def _examiner_name(exam):
    """Who ran the exam, as the sheet has to name them.

    ``CourseExam.examiner`` is never assigned by any write path today, so the
    person who signed is the only record of who examined — and a sheet with an
    empty examiner line is not the document §§ 20-21 asks for.
    """
    for user in (getattr(exam.examiner, "user", None), exam.examiner_signed_by):
        if user is None:
            continue
        return get_user_display_name(user)
    return ""


def _sheet_payload(exam):
    enrollment = exam.enrollment
    student = enrollment.user
    return {
        "uuid": exam.uuid,
        "type": exam.type,
        "status": exam.status,
        "scheduledAt": exam.scheduled_at,
        "theoryPoints": exam.theory_points,
        "practicePassed": exam.practice_passed,
        "courseScope": exam.course_scope,
        "remarks": exam.remarks,
        "resultNote": exam.result_note,
        "studentName": get_user_display_name(student),
        "category": enrollment.category,
        "schoolName": enrollment.school.name,
        "examinerName": _examiner_name(exam),
        "examinerSignedAt": exam.examiner_signed_at,
        "studentSignedAt": exam.student_signed_at,
    }


@extend_schema(responses=InternalExamSheetSerializer)
class SchoolInternalExamSheetView(APIView):
    """The internal exam sheet of one exam (L26-EGZ-02).

    Reading it is part of reading the student's paperwork; signing it is an exam
    management action, because a signature closes a document.
    """

    permission_classes = (IsAuthenticated,)

    def _get_exam(self, membership, enrollment_uuid, exam_uuid, *, for_update=False):
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership),
            uuid=enrollment_uuid,
        )
        queryset = CourseExam.objects.select_related(
            "enrollment",
            "enrollment__user",
            "enrollment__school",
            "examiner__user",
            "examiner_signed_by",
        )
        if for_update:
            # "Never signed twice" is a check followed by a save, so without the
            # row lock two concurrent signatures both read an unsigned sheet and
            # the second overwrites the first one's timestamp and signer.
            queryset = queryset.select_for_update(of=("self",))
        return get_object_or_404(queryset, uuid=exam_uuid, enrollment=enrollment)

    def get(self, request, school_uuid, enrollment_uuid, exam_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        exam = self._get_exam(membership, enrollment_uuid, exam_uuid)
        return Response(InternalExamSheetSerializer(_sheet_payload(exam)).data)

    @transaction.atomic
    def post(self, request, school_uuid, enrollment_uuid, exam_uuid):
        membership = get_school_exam_management_membership(request.user, school_uuid)
        exam = self._get_exam(membership, enrollment_uuid, exam_uuid, for_update=True)

        signature = (request.data or {}).get("signature")
        if signature == "student":
            sign_exam_sheet_as_student(exam)
        else:
            sign_exam_sheet_as_examiner(exam, signed_by=request.user)

        exam.refresh_from_db()
        return Response(InternalExamSheetSerializer(_sheet_payload(exam)).data)
