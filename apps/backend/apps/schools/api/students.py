from django.conf import settings
from django.db import transaction
from django.db.models import Prefetch
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework.exceptions import ValidationError as DRFValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.query_serializers import read_query
from apps.common.throttling import AtomicScopedRateThrottle
from apps.users.emails import describe_link_lifetime, send_school_invitation_message
from apps.users.exceptions import EmailUnavailable
from apps.users.services.email_adapters import EmailDeliveryError, EmailSuppressedError

from ..selectors.course_offers import get_active_offer_variants, get_school_enrollable_offers
from ..selectors.documents import get_student_card_documents
from ..selectors.exams import get_course_exam_queryset
from ..selectors.lessons import get_driving_lesson_queryset
from ..selectors.student_instructor_queue import (
    get_enrollment_instructor_history,
    get_enrollment_instructor_proposals,
)
from ..selectors.students import (
    apply_school_student_filters,
    get_school_student_enrollments,
    get_school_student_summary_counts,
    order_school_student_enrollments,
)
from ..selectors.theory import get_theory_attendance_summaries
from ..serializers.queries import StudentListQuerySerializer
from ..serializers.readiness import (
    CourseReadinessSerializer,
    CourseReadinessUpdateSerializer,
)
from ..serializers.student_detail import SchoolStudentDetailSerializer
from ..serializers.students import (
    SchoolStudentBirthDateSerializer,
    SchoolStudentEnrollmentCreatedSerializer,
    SchoolStudentEnrollmentCreateSerializer,
    SchoolStudentInvitationResponseSerializer,
    SchoolStudentListResponseSerializer,
)
from ..services.instructor_proposals import (
    expire_school_instructor_assignment_proposals,
)
from ..services.readiness import (
    build_readiness_payload,
)
from ..services.student_enrollment import (
    create_school_student_enrollment,
    fill_learner_birth_date_from_card,
    resolve_panel_learner_account,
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
        items = list(queryset.prefetch_related("installments")[offset : offset + limit])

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
                "installments",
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

    @extend_schema(request=SchoolStudentBirthDateSerializer)
    def patch(self, request, school_uuid, enrollment_uuid):
        membership = get_school_student_management_membership(request.user, school_uuid)
        enrollment = get_object_or_404(
            get_school_student_enrollments(membership).select_related("user"),
            uuid=enrollment_uuid,
        )
        serializer = SchoolStudentBirthDateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        fill_learner_birth_date_from_card(
            membership, enrollment, serializer.validated_data["birthDate"]
        )
        return self.get(request, school_uuid, enrollment_uuid)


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
            get_school_student_enrollments(membership),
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
            get_school_student_enrollments(membership),
            uuid=enrollment_uuid,
        )
        serializer = CourseReadinessUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save(enrollment=enrollment, updated_by=request.user)

        refreshed = get_object_or_404(
            get_school_student_enrollments(membership),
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
                birth_date=data.get("birthDate"),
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
        if learner.account_in_use:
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

        data = {"detail": "Zaproszenie zostało wysłane.", "linkLifetime": describe_link_lifetime()}
        if settings.EMAIL_DEBUG_LINKS:
            data["debugInvitationUrl"] = invitation_url
        return Response(data)
