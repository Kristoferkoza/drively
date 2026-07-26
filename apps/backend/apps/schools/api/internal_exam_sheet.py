from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import CourseExam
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


def _sheet_payload(exam):
    enrollment = exam.enrollment
    student = enrollment.user
    examiner = exam.examiner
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
        "studentName": f"{student.first_name} {student.last_name}".strip() or student.email,
        "category": enrollment.category,
        "schoolName": enrollment.school.name,
        "examinerName": (
            f"{examiner.user.first_name} {examiner.user.last_name}".strip() or examiner.user.email
            if examiner
            else ""
        ),
        "examinerSignedAt": exam.examiner_signed_at,
        "studentSignedAt": exam.student_signed_at,
    }


class SchoolInternalExamSheetView(APIView):
    """The internal exam sheet of one exam (L26-EGZ-02).

    Reading it is part of reading the student's paperwork; signing it is an exam
    management action, because a signature closes a document.
    """

    permission_classes = (IsAuthenticated,)

    def _get_exam(self, membership, enrollment_uuid, exam_uuid):
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership),
            uuid=enrollment_uuid,
        )
        return get_object_or_404(
            CourseExam.objects.select_related(
                "enrollment", "enrollment__user", "enrollment__school", "examiner__user"
            ),
            uuid=exam_uuid,
            enrollment=enrollment,
        )

    def get(self, request, school_uuid, enrollment_uuid, exam_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        exam = self._get_exam(membership, enrollment_uuid, exam_uuid)
        return Response(InternalExamSheetSerializer(_sheet_payload(exam)).data)

    @transaction.atomic
    def post(self, request, school_uuid, enrollment_uuid, exam_uuid):
        membership = get_school_exam_management_membership(request.user, school_uuid)
        exam = self._get_exam(membership, enrollment_uuid, exam_uuid)

        signature = (request.data or {}).get("signature")
        if signature == "student":
            sign_exam_sheet_as_student(exam)
        else:
            sign_exam_sheet_as_examiner(exam, signed_by=request.user)

        exam.refresh_from_db()
        return Response(InternalExamSheetSerializer(_sheet_payload(exam)).data)
