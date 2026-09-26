from django.db import transaction
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.response import Response
from rest_framework.views import APIView

from ..presenters.users import get_user_display_name
from ..selectors.exams import get_exam_for_sheet
from ..selectors.students import get_school_student_enrollments
from ..serializers.internal_exam_sheet import (
    InternalExamSheetSerializer,
    InternalExamSheetSignSerializer,
)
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

    Falls back to whoever signed, so an exam recorded before the examiner field existed still names a real person.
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
        # The signature needs one; the name alone may be a fallback to the signer.
        "examinerAssigned": exam.examiner_id is not None,
        "examinerSignedAt": exam.examiner_signed_at,
        "studentSignedAt": exam.student_signed_at,
    }


@extend_schema_view(
    get=extend_schema(responses=InternalExamSheetSerializer),
    post=extend_schema(
        request=InternalExamSheetSignSerializer, responses=InternalExamSheetSerializer
    ),
)
class SchoolInternalExamSheetView(APIView):
    """The internal exam sheet of one exam.

    Reading is part of the student's paperwork and signing is exam management, because a signature closes a document.
    """

    def _get_exam(self, membership, enrollment_uuid, exam_uuid, *, for_update=False):
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership),
            uuid=enrollment_uuid,
        )
        queryset = get_exam_for_sheet(for_update=for_update)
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
