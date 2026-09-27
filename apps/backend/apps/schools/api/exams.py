from django.db import transaction
from django.db.models import F
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.exceptions import StaleWrite
from apps.common.query_serializers import read_query

from ..models import CourseExamKind
from ..models.choices import SchoolStaffDataScope
from ..presenters.exams import describe_exam_update_conflict
from ..selectors.exams import (
    apply_school_exam_filters,
    get_course_exam_counts,
    get_course_exam_queryset,
    get_exam_examiner_options,
    get_exam_student_options,
    get_school_course_exam_queryset,
    order_course_exams,
)
from ..selectors.pass_rate import (
    build_pass_rate_breakdown,
    build_practical_exam_attempt_summary,
    get_practical_exam_attempt_queryset,
)
from ..selectors.students import get_scoped_enrollment_ids, get_user_course_enrollments
from ..serializers.exam_reads import (
    CourseExamExaminerOptionSerializer,
    CourseExamListResponseSerializer,
    CourseExamSerializer,
    CourseExamStudentOptionSerializer,
    PracticalExamAttemptListResponseSerializer,
)
from ..serializers.exams import CourseExamUpdateSerializer, CourseExamWriteSerializer
from ..serializers.queries import (
    CourseExamListQuerySerializer,
    PracticalExamAttemptListQuerySerializer,
)
from ..services.exams import create_exam_notification, create_exam_reassignment_notifications
from ..services.readiness import sync_readiness_from_exams
from ..services.student_lesson_booking import get_user_active_course_or_404
from .memberships import (
    get_school_exam_management_membership,
    get_school_exam_membership,
    get_staff_membership_with_capabilities,
)


def _truncate_to_milliseconds(value):
    return value.replace(microsecond=(value.microsecond // 1000) * 1000)


def _is_stale_write(expected_updated_at, current_updated_at) -> bool:
    """Has the row moved since the client last read it.

    The row lock serializes two writers but does not stop the second overwriting the first, and the comparison is at millisecond precision, because a JS date cannot carry the microseconds PostgreSQL stores.
    """
    if expected_updated_at is None:
        return False
    return _truncate_to_milliseconds(expected_updated_at) != _truncate_to_milliseconds(
        current_updated_at
    )


def get_school_quality_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("reviews:view",),
        "Nie masz uprawnień do przeglądania opinii i zdawalności tej szkoły.",
    )


@extend_schema(responses=PracticalExamAttemptListResponseSerializer)
class SchoolPracticalExamAttemptListView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_quality_membership(request.user, school_uuid)
        school_queryset = get_practical_exam_attempt_queryset(membership.school)
        # The rate stays school-wide because the starosta publishes it anyway,
        # while the attempts name students, so the list follows the roster scope.
        listed_queryset = school_queryset.filter(
            enrollment__in=get_scoped_enrollment_ids(membership)
        )
        total_count = listed_queryset.count()
        query = read_query(PracticalExamAttemptListQuerySerializer, request)
        offset, limit = query["offset"], query["limit"]
        items = list(listed_queryset[offset : offset + limit])

        serializer = PracticalExamAttemptListResponseSerializer(
            {
                "items": items,
                "totalCount": total_count,
                "summary": {
                    **build_practical_exam_attempt_summary(school_queryset),
                    "scope": SchoolStaffDataScope.SCHOOL,
                },
                "breakdown": build_pass_rate_breakdown(membership),
            }
        )
        return Response(serializer.data)


@extend_schema_view(
    get=extend_schema(responses=CourseExamListResponseSerializer),
    post=extend_schema(request=CourseExamWriteSerializer, responses={201: CourseExamSerializer}),
)
class SchoolCourseExamListCreateView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_exam_membership(request.user, school_uuid)
        query = read_query(CourseExamListQuerySerializer, request)
        base_queryset = get_school_course_exam_queryset(membership)
        queryset = apply_school_exam_filters(base_queryset, query)
        scheduled_count, passed_count, failed_count, upcoming_count = get_course_exam_counts(
            queryset
        )
        queryset = order_course_exams(queryset, query.get("sortBy"))

        total_count = queryset.count()
        offset, limit = query["offset"], query["limit"]
        items = list(queryset[offset : offset + limit])

        serializer = CourseExamListResponseSerializer(
            {
                "items": items,
                "totalCount": total_count,
                "scheduledCount": scheduled_count,
                "passedCount": passed_count,
                "failedCount": failed_count,
                "upcomingCount": upcoming_count,
            }
        )
        return Response(serializer.data)

    @transaction.atomic
    def post(self, request, school_uuid):
        membership = get_school_exam_management_membership(request.user, school_uuid)
        serializer = CourseExamWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        exam = serializer.save(
            user=request.user,
            membership=membership,
            allow_state=False,
        )
        create_exam_notification(exam, created=True)
        response_serializer = CourseExamSerializer(exam)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(responses=CourseExamExaminerOptionSerializer(many=True))
class SchoolCourseExamExaminerOptionsView(APIView):
    """Staff the office may name as the examiner.

    Gated like recording one, so the picker offers nothing the write would refuse.
    """

    def get(self, request, school_uuid):
        membership = get_school_exam_management_membership(request.user, school_uuid)
        options = get_exam_examiner_options(membership.school)
        return Response(CourseExamExaminerOptionSerializer(options, many=True).data)


@extend_schema(responses=CourseExamStudentOptionSerializer(many=True))
class SchoolCourseExamStudentOptionsView(APIView):
    """Learners the office may name on an exam.

    Gated like recording one, and unpaginated: the dialog offers a closed list, so a page size would hide the learners past it.
    """

    def get(self, request, school_uuid):
        membership = get_school_exam_management_membership(request.user, school_uuid)
        options = get_exam_student_options(membership)
        return Response(CourseExamStudentOptionSerializer(options, many=True).data)


@extend_schema(request=CourseExamUpdateSerializer, responses=CourseExamSerializer)
class SchoolCourseExamDetailView(APIView):

    @transaction.atomic
    def patch(self, request, school_uuid, exam_uuid):
        membership = get_school_exam_management_membership(request.user, school_uuid)
        exam = get_object_or_404(
            get_school_course_exam_queryset(membership).select_for_update(of=("self",)),
            uuid=exam_uuid,
        )
        old_status = exam.status
        old_scheduled_at = exam.scheduled_at
        old_enrollment = exam.enrollment
        serializer = CourseExamUpdateSerializer(
            data=request.data,
            context={"instance": exam},
        )
        serializer.is_valid(raise_exception=True)
        if _is_stale_write(serializer.validated_data.get("expectedUpdatedAt"), exam.updated_at):
            raise StaleWrite(describe_exam_update_conflict(exam))
        exam = serializer.save(
            user=request.user,
            membership=membership,
            instance=exam,
            allow_state=False,
        )
        if exam.enrollment_id != old_enrollment.id:
            # The exam left the old enrolment, so its readiness flags drop a
            # result that is no longer theirs; the sync below covers only the new one.
            sync_readiness_from_exams(old_enrollment, updated_by=request.user)
            create_exam_reassignment_notifications(exam, previous_enrollment=old_enrollment)
        # Not `elif`: one request can reassign and change the result, and the
        # new student deserves the result, not just the fact of an exam arriving.
        if exam.status != old_status or exam.scheduled_at != old_scheduled_at:
            create_exam_notification(exam, created=False)
        response_serializer = CourseExamSerializer(exam)
        return Response(response_serializer.data)


@extend_schema_view(
    get=extend_schema(responses=CourseExamSerializer(many=True)),
    post=extend_schema(request=CourseExamWriteSerializer, responses={201: CourseExamSerializer}),
)
class MyCourseExamListCreateView(APIView):

    def get(self, request, course_uuid):
        enrollment = get_object_or_404(
            get_user_course_enrollments(request.user),
            uuid=course_uuid,
        )
        exams = (
            get_course_exam_queryset()
            .filter(enrollment=enrollment)
            .order_by(
                F("scheduled_at").asc(nulls_last=True),
                "created_at",
                "id",
            )
        )
        serializer = CourseExamSerializer(exams, many=True)
        return Response(serializer.data)

    @transaction.atomic
    def post(self, request, course_uuid):
        # The lesson paths' lookup, because that helper is where row level
        # security is told whose course this is, and it locks the enrolment only.
        enrollment = get_user_active_course_or_404(request.user, course_uuid, for_update=True)
        payload = {**request.data}
        payload.setdefault("examKind", CourseExamKind.STATE)
        serializer = CourseExamWriteSerializer(data=payload)
        serializer.is_valid(raise_exception=True)
        exam = serializer.save(
            user=request.user,
            enrollment=enrollment,
            allow_internal=False,
        )
        create_exam_notification(exam, created=True)
        response_serializer = CourseExamSerializer(exam)
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(request=CourseExamUpdateSerializer, responses=CourseExamSerializer)
class MyCourseExamDetailView(APIView):

    @transaction.atomic
    def patch(self, request, course_uuid, exam_uuid):
        # The lesson paths' lookup, because that helper is where row level
        # security is told whose course this is, and it locks the enrolment only.
        enrollment = get_user_active_course_or_404(request.user, course_uuid, for_update=True)
        exam = get_object_or_404(
            get_course_exam_queryset()
            .select_for_update(of=("self",))
            .filter(
                enrollment=enrollment,
                kind=CourseExamKind.STATE,
            ),
            uuid=exam_uuid,
        )
        old_status = exam.status
        old_scheduled_at = exam.scheduled_at
        payload = {**request.data}
        payload.setdefault("examKind", CourseExamKind.STATE)
        serializer = CourseExamUpdateSerializer(
            data=payload,
            context={"instance": exam},
        )
        serializer.is_valid(raise_exception=True)
        if _is_stale_write(serializer.validated_data.get("expectedUpdatedAt"), exam.updated_at):
            raise StaleWrite(describe_exam_update_conflict(exam))
        exam = serializer.save(
            user=request.user,
            enrollment=enrollment,
            instance=exam,
            allow_internal=False,
        )
        if exam.status != old_status or exam.scheduled_at != old_scheduled_at:
            create_exam_notification(exam, created=False)
        response_serializer = CourseExamSerializer(exam)
        return Response(response_serializer.data)
