from django.conf import settings
from django.db import transaction
from django.db.models import Prefetch
from django.http import Http404
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.exceptions import ValidationError as DRFValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.query_serializers import PagedQuerySerializer, read_query
from apps.common.throttling import AtomicScopedRateThrottle
from apps.users.emails import send_school_invitation_message
from apps.users.exceptions import EmailUnavailable
from apps.users.services.email_delivery import EmailDeliveryError, EmailSuppressedError

from ..selectors.course_offers import get_active_offer_variants, get_school_enrollable_offers
from ..selectors.documents import get_student_card_documents
from ..selectors.exams import get_course_exam_queryset
from ..selectors.lessons import get_driving_lesson_queryset
from ..selectors.object_scope import instructor_within_branch_scope
from ..selectors.staff import get_assignable_instructors, get_school_teaching_instructors
from ..selectors.students import (
    apply_school_student_filters,
    get_enrollment_instructor_history,
    get_enrollment_instructor_proposals,
    get_instructor_assignment_proposal,
    get_school_preferred_instructor_queue_enrollments,
    get_school_student_enrollments,
    get_school_student_summary_counts,
    get_school_waiting_instructor_enrollments,
    get_school_waiting_queue_summary_counts,
    lock_scoped_enrollment,
    order_school_student_enrollments,
)
from ..selectors.theory import get_theory_attendance_summaries
from ..serializers.enrollments.instructors import get_enrollment_instructor_payload
from ..serializers.queries import StudentListQuerySerializer
from ..serializers.readiness import (
    CourseReadinessSerializer,
    CourseReadinessUpdateSerializer,
)
from ..serializers.student_wait_estimates import build_school_student_wait_estimates
from ..serializers.students import (
    SchoolPreferredInstructorQueueResponseSerializer,
    SchoolStudentDetailSerializer,
    SchoolStudentEnrollmentCreatedSerializer,
    SchoolStudentEnrollmentCreateSerializer,
    SchoolStudentInstructorAssignmentSerializer,
    SchoolStudentInstructorOptionsResponseSerializer,
    SchoolStudentInstructorProposalCancelSerializer,
    SchoolStudentInstructorProposalSerializer,
    SchoolStudentInvitationResponseSerializer,
    SchoolStudentListResponseSerializer,
    SchoolStudentWaitingInstructorResponseSerializer,
)
from ..services.instructor_proposals import (
    cancel_instructor_assignment_proposal,
    create_instructor_assignment_proposal,
    expire_school_instructor_assignment_proposals,
)
from ..services.readiness import (
    build_readiness_payload,
    get_required_course_document_types_for,
)
from ..services.student_enrollment import (
    create_school_student_enrollment,
    resolve_panel_learner_account,
)
from ..services.student_instructors import (
    assign_course_instructor,
    get_assignable_instructor_or_error,
)
from .memberships import get_school_student_management_membership, get_school_student_membership


@extend_schema_view(
    get=extend_schema(
        operation_id="v1_schools_memberships_students_list",
        responses=SchoolStudentListResponseSerializer,
    )
)
class SchoolStudentListView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        query = read_query(StudentListQuerySerializer, request)
        queryset = get_school_student_enrollments(membership)
        queryset = apply_school_student_filters(queryset, query)
        queryset = order_school_student_enrollments(queryset, query.get("sortBy") or "name-asc")

        total_count = queryset.count()
        offset, limit = query["offset"], query["limit"]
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
        query = read_query(PagedQuerySerializer, request)
        offset, limit = query["offset"], query["limit"]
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
                "wait_estimates": build_school_student_wait_estimates(items),
                "required_types_by_enrollment": get_required_course_document_types_for(items),
            },
        )
        return Response(serializer.data)


@extend_schema(responses=SchoolPreferredInstructorQueueResponseSerializer)
class SchoolPreferredInstructorQueueView(APIView):

    def get(self, request, school_uuid, instructor_uuid):
        membership = get_school_student_membership(request.user, school_uuid)
        expire_school_instructor_assignment_proposals(membership.school)
        instructor = get_object_or_404(
            get_school_teaching_instructors(membership.school),
            user__uuid=instructor_uuid,
        )
        # The rows below are narrowed already, but the header names the
        # instructor, and resolving them across the whole school let a uuid
        # alone confirm that another branch's instructor exists. Out of reach
        # answers the same as absent, the way the assignment picker does.
        if not instructor_within_branch_scope(membership, instructor):
            raise Http404
        queryset = get_school_preferred_instructor_queue_enrollments(
            membership,
            instructor,
        )

        total_count = queryset.count()
        query = read_query(PagedQuerySerializer, request)
        offset, limit = query["offset"], query["limit"]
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
                "wait_estimates": build_school_student_wait_estimates(items),
                "required_types_by_enrollment": get_required_course_document_types_for(items),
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
                    queryset=get_student_card_documents(),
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
                    queryset=get_enrollment_instructor_history(),
                    to_attr="prefetched_instructor_assignment_history",
                ),
                Prefetch(
                    "instructor_assignment_proposals",
                    queryset=get_enrollment_instructor_proposals(),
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
            # The lock is taken on its own row first, then the annotated
            # queryset is re-read for the payload.
            get_object_or_404(
                lock_scoped_enrollment(membership),
                uuid=enrollment_uuid,
            )
        qs = get_school_student_enrollments(membership)
        return get_object_or_404(qs, uuid=enrollment_uuid)

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = self._get_enrollment(membership, enrollment_uuid)
        instructors = get_assignable_instructors(membership, enrollment.category)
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
            membership,
            serializer.validated_data.get("instructorUuid"),
            enrollment.category,
            current=enrollment.assigned_instructor,
        )
        assign_course_instructor(
            enrollment,
            instructor=instructor,
            note=serializer.validated_data.get("note", ""),
            changed_by=request.user,
            override_reason=serializer.validated_data.get("overrideReason", ""),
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
            membership,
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
            get_instructor_assignment_proposal(),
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
        # staff wrote the checklist note, staff reads it back.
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


@extend_schema(
    request=SchoolStudentEnrollmentCreateSerializer,
    responses={201: SchoolStudentEnrollmentCreatedSerializer},
)
class SchoolStudentEnrollmentCreateView(APIView):
    """The office puts a learner on a course, without a checkout.

    Everything deciding hours comes from the school's own price list rather than the request, so nobody enrols on another school's offer.
    """

    def _get_offer(self, membership, offer_uuid):
        return get_object_or_404(
            get_school_enrollable_offers(membership.school),
            uuid=offer_uuid,
        )

    def _get_variant(self, offer, variant_uuid):
        if variant_uuid is None:
            return None
        return get_object_or_404(
            get_active_offer_variants(offer),
            uuid=variant_uuid,
        )

    @transaction.atomic
    def post(self, request, school_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        serializer = SchoolStudentEnrollmentCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        offer = self._get_offer(membership, data["offerUuid"])
        enrollment = create_school_student_enrollment(
            membership=membership,
            user=resolve_panel_learner_account(
                membership,
                email=data["email"].strip(),
                first_name=data["firstName"].strip(),
                last_name=data["lastName"].strip(),
                phone=data.get("phone", "").strip(),
            ),
            created_by=request.user,
            offer=offer,
            variant=self._get_variant(offer, data.get("variantUuid")),
            total_price=data["totalPrice"],
            started_at=data.get("startedAt"),
            branch_uuid=data.get("branchUuid"),
        )
        return Response({"uuid": str(enrollment.uuid)}, status=201)


@extend_schema(
    # No body: the enrolment in the address is the whole request, so the
    # operation stays on the body-less list in tests/api_schema_baseline.py.
    request=None,
    responses={
        200: SchoolStudentInvitationResponseSerializer,
        503: SchoolStudentInvitationResponseSerializer,
    },
)
class SchoolStudentInvitationView(APIView):
    """The school hands a learner the way into their own account.

    Only for an account nobody has used yet, or "my learner" becomes a lever on somebody else's login; after that the ordinary reset belongs to the person.
    """

    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = "school_student_invitation"

    def post(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership).select_related("user", "school"),
            uuid=enrollment_uuid,
        )
        learner = enrollment.user
        if learner.email_verified_at or learner.has_usable_password():
            raise DRFValidationError(
                {
                    "detail": (
                        "Ten kursant korzysta już ze swojego konta. "
                        "Hasło może zmienić sam, przez „Nie pamiętam hasła”."
                    )
                },
                code="account_already_in_use",
            )

        try:
            invitation_url = send_school_invitation_message(
                learner, school_name=enrollment.school.name
            )
        except EmailSuppressedError:
            raise DRFValidationError(
                {
                    "detail": (
                        "Nie możemy wysyłać wiadomości na ten adres. "
                        "Sprawdź go z kursantem i popraw w jego danych."
                    )
                },
                code="email_undeliverable",
            ) from None
        except EmailDeliveryError:
            raise EmailUnavailable(
                "Nie udało się wysłać zaproszenia. Spróbuj ponownie za chwilę."
            ) from None

        data = {"detail": "Zaproszenie zostało wysłane."}
        if settings.EMAIL_DEBUG_LINKS:
            data["debugInvitationUrl"] = invitation_url
        return Response(data)
