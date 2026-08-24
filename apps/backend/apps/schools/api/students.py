from django.db import transaction
from django.db.models import Prefetch
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param

from ..models import (
    CourseDocument,
    CourseEnrollment,
    CourseInstructorAssignmentHistory,
    InstructorAssignmentProposal,
    SchoolStaffMembership,
)
from ..selectors.exams import get_course_exam_queryset
from ..selectors.lessons import get_driving_lesson_queryset
from ..selectors.students import (
    apply_school_student_filters,
    apply_student_scope,
    get_school_preferred_instructor_queue_enrollments,
    get_school_student_enrollments,
    get_school_student_summary_counts,
    get_school_waiting_instructor_enrollments,
    get_school_waiting_queue_summary_counts,
    order_school_student_enrollments,
)
from ..selectors.theory import get_theory_attendance_summaries
from ..serializers.enrollments.instructors import get_enrollment_instructor_payload
from ..serializers.readiness import (
    CourseReadinessSerializer,
    CourseReadinessUpdateSerializer,
)
from ..serializers.students import (
    SchoolPreferredInstructorQueueResponseSerializer,
    SchoolStudentDetailSerializer,
    SchoolStudentInstructorAssignmentSerializer,
    SchoolStudentInstructorOptionsResponseSerializer,
    SchoolStudentInstructorProposalCancelSerializer,
    SchoolStudentInstructorProposalSerializer,
    SchoolStudentListResponseSerializer,
    SchoolStudentWaitingInstructorResponseSerializer,
)
from ..services.instructor_proposals import (
    cancel_instructor_assignment_proposal,
    create_instructor_assignment_proposal,
    expire_school_instructor_assignment_proposals,
)
from ..services.readiness import build_readiness_payload
from ..services.student_instructors import (
    assign_course_instructor,
    get_assignable_instructor_or_error,
    get_assignable_instructors,
)
from .memberships import get_school_student_management_membership, get_school_student_membership


@extend_schema(responses=SchoolStudentListResponseSerializer)
class SchoolStudentListView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        queryset = get_school_student_enrollments(membership)
        queryset = apply_school_student_filters(queryset, request)
        queryset = order_school_student_enrollments(
            queryset,
            request.query_params.get("sortBy") or "name-asc",
        )

        total_count = queryset.count()
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request)
        items = list(queryset[offset : offset + limit])

        serializer = SchoolStudentListResponseSerializer(
            {
                "items": items,
                "totalCount": total_count,
                **get_school_student_summary_counts(queryset),
            },
            context={
                "membership": membership,
                "theory_attendance_summaries": get_theory_attendance_summaries(items),
            },
        )
        return Response(serializer.data)


@extend_schema(responses=SchoolStudentWaitingInstructorResponseSerializer)
class SchoolStudentWaitingInstructorListView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        expire_school_instructor_assignment_proposals(membership.school)
        queryset = get_school_waiting_instructor_enrollments(membership)

        total_count = queryset.count()
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request)
        items = list(queryset[offset : offset + limit])

        serializer = SchoolStudentWaitingInstructorResponseSerializer(
            {
                "items": items,
                "totalCount": total_count,
                **get_school_waiting_queue_summary_counts(queryset),
            },
            context={
                "membership": membership,
                "theory_attendance_summaries": get_theory_attendance_summaries(items),
            },
        )
        return Response(serializer.data)


@extend_schema(responses=SchoolPreferredInstructorQueueResponseSerializer)
class SchoolPreferredInstructorQueueView(APIView):

    def get(self, request, school_uuid, instructor_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        expire_school_instructor_assignment_proposals(membership.school)
        instructor = get_object_or_404(
            SchoolStaffMembership.objects.filter(
                school=membership.school,
                permissions__canTeachLessons=True,
            ).select_related("user"),
            user__uuid=instructor_uuid,
        )
        queryset = get_school_preferred_instructor_queue_enrollments(
            membership,
            instructor,
        )

        total_count = queryset.count()
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request)
        items = list(queryset[offset : offset + limit])

        serializer = SchoolPreferredInstructorQueueResponseSerializer(
            {
                "instructor": instructor,
                "items": items,
                "totalCount": total_count,
                **get_school_waiting_queue_summary_counts(queryset),
            },
            context={
                "membership": membership,
                "theory_attendance_summaries": get_theory_attendance_summaries(items),
            },
        )
        return Response(serializer.data)


@extend_schema(responses=SchoolStudentDetailSerializer)
class SchoolStudentDetailView(APIView):

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        expire_school_instructor_assignment_proposals(membership.school)
        recent_lessons = (
            get_driving_lesson_queryset()
            .select_related(
                "cancelled_by",
            )
            .order_by("-starts_at", "-id")
        )
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership).prefetch_related(
                Prefetch(
                    "driving_lessons",
                    queryset=recent_lessons,
                    to_attr="prefetched_recent_lessons",
                ),
                Prefetch(
                    "documents",
                    queryset=CourseDocument.objects.select_related("verified_by").order_by(
                        "type", "id"
                    ),
                    to_attr="prefetched_course_documents",
                ),
                Prefetch(
                    "exams",
                    queryset=get_course_exam_queryset()
                    .select_related(
                        "created_by",
                        "updated_by",
                    )
                    .order_by(
                        "scheduled_at",
                        "created_at",
                        "id",
                    ),
                    to_attr="prefetched_course_exams",
                ),
                Prefetch(
                    "instructor_assignment_history",
                    queryset=CourseInstructorAssignmentHistory.objects.select_related(
                        "previous_instructor",
                        "previous_instructor__user",
                        "assigned_instructor",
                        "assigned_instructor__user",
                        "changed_by",
                    ).order_by("-created_at", "-id"),
                    to_attr="prefetched_instructor_assignment_history",
                ),
                Prefetch(
                    "instructor_assignment_proposals",
                    queryset=InstructorAssignmentProposal.objects.select_related(
                        "proposed_instructor",
                        "proposed_instructor__user",
                        "previous_preferred_instructor",
                        "previous_preferred_instructor__user",
                        "previous_assigned_instructor",
                        "previous_assigned_instructor__user",
                        "created_by",
                    ).order_by("-created_at", "-id"),
                    to_attr="prefetched_instructor_assignment_proposals",
                ),
            ),
            uuid=enrollment_uuid,
        )
        serializer = SchoolStudentDetailSerializer(enrollment, context={"membership": membership})
        return Response(serializer.data)


@extend_schema_view(
    get=extend_schema(responses=SchoolStudentInstructorOptionsResponseSerializer),
    patch=extend_schema(
        request=SchoolStudentInstructorAssignmentSerializer,
        responses=SchoolStudentDetailSerializer,
    ),
)
class SchoolStudentInstructorAssignmentView(APIView):

    def _get_enrollment(self, membership, enrollment_uuid, *, lock=False):
        if lock:
            # select_for_update() is incompatible with GROUP BY (annotations),
            # so lock on a plain queryset, then re-read with annotations below.
            # Scoped as well: a row this membership may not see is not a row it
            # may lock and then mutate.
            get_object_or_404(
                apply_student_scope(
                    CourseEnrollment.objects.select_for_update(of=("self",)).filter(
                        school=membership.school
                    ),
                    membership,
                ),
                uuid=enrollment_uuid,
            )
        qs = get_school_student_enrollments(membership)
        return get_object_or_404(qs, uuid=enrollment_uuid)

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = self._get_enrollment(membership, enrollment_uuid)
        instructors = get_assignable_instructors(membership.school, enrollment.category)
        serializer = SchoolStudentInstructorOptionsResponseSerializer(
            {
                "current": get_enrollment_instructor_payload(enrollment),
                "options": instructors,
            }
        )
        return Response(serializer.data)

    @transaction.atomic
    def patch(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = self._get_enrollment(membership, enrollment_uuid, lock=True)
        serializer = SchoolStudentInstructorAssignmentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        instructor = get_assignable_instructor_or_error(
            membership.school,
            serializer.validated_data.get("instructorUuid"),
            enrollment.category,
        )
        assign_course_instructor(
            enrollment,
            instructor=instructor,
            note=serializer.validated_data.get("note", ""),
            changed_by=request.user,
        )

        refreshed = self._get_enrollment(membership, enrollment_uuid)
        response_serializer = SchoolStudentDetailSerializer(
            refreshed, context={"membership": membership}
        )
        return Response(response_serializer.data)


@extend_schema(
    request=SchoolStudentInstructorProposalSerializer, responses=SchoolStudentDetailSerializer
)
class SchoolStudentInstructorProposalView(APIView):

    def _get_enrollment(self, membership, enrollment_uuid):
        return get_object_or_404(
            get_school_student_enrollments(membership),
            uuid=enrollment_uuid,
        )

    def post(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = self._get_enrollment(membership, enrollment_uuid)
        serializer = SchoolStudentInstructorProposalSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        proposed_instructor = get_assignable_instructor_or_error(
            membership.school,
            serializer.validated_data["instructorUuid"],
            enrollment.category,
        )
        create_instructor_assignment_proposal(
            enrollment,
            proposed_instructor=proposed_instructor,
            reason=serializer.validated_data["reason"],
            message=serializer.validated_data.get("message", ""),
            expires_at=serializer.validated_data.get("expiresAt"),
            created_by=request.user,
        )

        refreshed = self._get_enrollment(membership, enrollment_uuid)
        response_serializer = SchoolStudentDetailSerializer(
            refreshed, context={"membership": membership}
        )
        return Response(response_serializer.data)


@extend_schema(
    request=SchoolStudentInstructorProposalCancelSerializer,
    responses=SchoolStudentDetailSerializer,
)
class SchoolStudentInstructorProposalCancelView(APIView):

    def patch(self, request, school_uuid, enrollment_uuid, proposal_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership),
            uuid=enrollment_uuid,
        )
        proposal = get_object_or_404(
            InstructorAssignmentProposal.objects.select_related(
                "enrollment",
                "enrollment__school",
                "previous_assigned_instructor",
                "proposed_instructor",
                "proposed_instructor__user",
            ),
            uuid=proposal_uuid,
            enrollment=enrollment,
            school=membership.school,
        )
        serializer = SchoolStudentInstructorProposalCancelSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cancel_instructor_assignment_proposal(
            proposal,
            cancelled_by=request.user,
            note=serializer.validated_data.get("note", ""),
        )

        refreshed = get_object_or_404(
            get_school_student_enrollments(membership),
            uuid=enrollment_uuid,
        )
        response_serializer = SchoolStudentDetailSerializer(
            refreshed, context={"membership": membership}
        )
        return Response(response_serializer.data)


@extend_schema_view(
    get=extend_schema(responses=CourseReadinessSerializer),
    patch=extend_schema(
        request=CourseReadinessUpdateSerializer,
        responses=CourseReadinessSerializer,
    ),
)
class SchoolStudentReadinessView(APIView):

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership).prefetch_related(
                "documents__attachments__uploaded_by"
            ),
            uuid=enrollment_uuid,
        )
        # QA-WEB-029: staff wrote the checklist note, staff reads it back.
        serializer = CourseReadinessSerializer(
            build_readiness_payload(enrollment, include_staff_notes=True)
        )
        return Response(serializer.data)

    def patch(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership).prefetch_related(
                "documents__attachments__uploaded_by"
            ),
            uuid=enrollment_uuid,
        )
        serializer = CourseReadinessUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(enrollment=enrollment, updated_by=request.user)

        refreshed = get_object_or_404(
            get_school_student_enrollments(membership).prefetch_related(
                "documents__attachments__uploaded_by"
            ),
            uuid=enrollment_uuid,
        )
        response_serializer = CourseReadinessSerializer(
            build_readiness_payload(refreshed, include_staff_notes=True)
        )
        return Response(response_serializer.data)
