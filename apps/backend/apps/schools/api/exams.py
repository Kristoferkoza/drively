from django.db import transaction
from django.db.models import F
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param

from ..models import CourseExamKind
from ..presenters.exams import describe_exam_update_conflict
from ..selectors.exams import (
    apply_school_exam_filters,
    get_course_exam_counts,
    get_course_exam_queryset,
    get_exam_examiner_options,
    get_school_course_exam_queryset,
    order_course_exams,
)
from ..selectors.pass_rate import (
    build_pass_rate_breakdown,
    build_practical_exam_attempt_summary,
    get_practical_exam_attempt_queryset,
)
from ..selectors.students import get_scoped_enrollment_ids, get_user_course_enrollments
from ..serializers.exams import (
    CourseExamExaminerOptionSerializer,
    CourseExamListResponseSerializer,
    CourseExamSerializer,
    CourseExamUpdateSerializer,
    CourseExamWriteSerializer,
    PracticalExamAttemptListResponseSerializer,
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
    """QA-WEB-068: has the row moved since the client last read it.

    `expected_updated_at` is the client's own copy of `updatedAt`, echoed back
    as `expectedUpdatedAt`. `select_for_update` (see the two `.patch()` methods
    below) already serializes two concurrent writers, so by the time either
    request reaches this check it is reading the row's true, current, committed
    `updated_at` under PostgreSQL's read-committed isolation, never a stale
    snapshot from before the lock was granted. Without this comparison the
    second writer to commit still just overwrites the first, unconditionally,
    and its `200` response answers with its own submitted result as if nothing
    else had happened.

    Both sides are compared at millisecond precision: `updated_at` carries
    microseconds from PostgreSQL, but a JS `Date` (what the web client's
    `expectedUpdatedAt` round-trips through) cannot represent anything finer
    than a millisecond, so comparing full precision would flag every write as
    "stale" purely from that round trip, never from an actual second writer.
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
        # The rate and its breakdown stay school-wide on purpose: that number is
        # published by the starosta and this product already shows it in public
        # search. The individual attempts are not, each row names a student,
        # so the list follows the roster scope (L26-KUR-01) while the aggregate
        # keeps answering the question the module exists for.
        listed_queryset = school_queryset.filter(
            enrollment__in=get_scoped_enrollment_ids(membership)
        )
        total_count = listed_queryset.count()
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request, default=20)
        items = list(listed_queryset[offset : offset + limit])

        serializer = PracticalExamAttemptListResponseSerializer(
            {
                "items": items,
                "totalCount": total_count,
                "summary": build_practical_exam_attempt_summary(school_queryset),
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
        base_queryset = get_school_course_exam_queryset(membership)
        queryset = apply_school_exam_filters(base_queryset, request)
        scheduled_count, passed_count, failed_count, upcoming_count = get_course_exam_counts(
            queryset
        )
        queryset = order_course_exams(queryset, request.query_params.get("sortBy"))

        total_count = queryset.count()
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request, default=20)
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
    """Staff the office may name as the examiner (L26-EGZ-02).

    Gated exactly like the ability to record it: the picker offers nothing to
    a role that could not submit `examinerUuid` on the write endpoint anyway.
    """

    def get(self, request, school_uuid):
        membership = get_school_exam_management_membership(request.user, school_uuid)
        options = get_exam_examiner_options(membership.school)
        return Response(CourseExamExaminerOptionSerializer(options, many=True).data)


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
            return Response(
                {"detail": describe_exam_update_conflict(exam)},
                status=status.HTTP_409_CONFLICT,
            )
        exam = serializer.save(
            user=request.user,
            membership=membership,
            instance=exam,
            allow_state=False,
        )
        if exam.enrollment_id != old_enrollment.id:
            # The exam left the old enrollment's record, so its readiness
            # flags (`internal_theory_exam_passed` and friends) need to drop
            # a result that no longer belongs to it (`sync_readiness_from_exam`
            # below only recomputes the *new* enrollment it now sits on).
            sync_readiness_from_exams(old_enrollment, updated_by=request.user)
            create_exam_reassignment_notifications(exam, previous_enrollment=old_enrollment)
        # Not `elif`: a single request can both reassign and change the
        # status or date (the panel form always submits the whole exam), and
        # the newly-assigned student deserves the result, not just the fact
        # that an exam landed on their account.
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
        # Same lookup the lesson paths use, and the reason to share it is not
        # brevity: that helper is where row level security is told whose course
        # this is, and locking only the enrollment row rather than every joined
        # table is its behaviour too (L26-SEC-09).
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
        # Same lookup the lesson paths use, and the reason to share it is not
        # brevity: that helper is where row level security is told whose course
        # this is, and locking only the enrollment row rather than every joined
        # table is its behaviour too (L26-SEC-09).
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
            return Response(
                {"detail": describe_exam_update_conflict(exam)},
                status=status.HTTP_409_CONFLICT,
            )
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
