import uuid

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied, ValidationError as DRFValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param
from apps.users.serializers.common import get_client_ip

from ..models import LessonDocumentationAuditAction, LessonDocumentationReminderLevel
from ..selectors.lesson_documentation import (
    entry_due_level,
    outstanding_official_entries,
)
from ..selectors.lessons import (
    apply_instructor_lesson_scope,
    apply_school_lesson_filters,
    get_driving_lesson_queryset,
)
from ..serializers.lesson_documentation import (
    EnrollmentDocumentationCardResponseSerializer,
    LessonDocumentationAuditLogListSerializer,
    LessonDocumentationExportPayloadSerializer,
    LessonDocumentationExportQuerySerializer,
    LessonDocumentationResponseSerializer,
    LessonDocumentationUpdateSerializer,
    LessonEntryAmendmentCreateSerializer,
    LessonEntryAmendmentListSerializer,
    LessonEntryAmendmentResolutionSerializer,
    LessonEntryAmendmentSerializer,
    LessonOfficialEntrySignatureSerializer,
    MyCourseLessonCardSerializer,
)
from ..serializers.lesson_documentation_outstanding import LessonDocumentationOutstandingSerializer
from ..serializers.lessons import (
    DrivingLessonBackdatedCreateSerializer,
    DrivingLessonCancelSerializer,
    DrivingLessonCompleteSerializer,
    DrivingLessonNoShowSerializer,
    DrivingLessonSerializer,
    DrivingLessonWriteSerializer,
    MyCourseCalendarRangeQuerySerializer,
    MyCourseCalendarRangeResponseSerializer,
    MyCourseLessonCancelSerializer,
    MyCourseLessonProposalResponseSerializer,
    MyCourseLessonRescheduleSerializer,
    MyCourseLessonReservationSerializer,
    MyCourseLessonSlotQuerySerializer,
    MyCourseLessonSlotResponseSerializer,
    SchoolDrivingLessonListResponseSerializer,
)
from ..serializers.schedule_responses import SchoolLessonOptionsSerializer
from ..services.lesson_documentation import (
    apply_outstanding_documentation_scope,
    approve_lesson_entry_amendment,
    build_enrollment_documentation_card_payload,
    build_lesson_documentation_export_payload,
    build_lesson_documentation_payload,
    can_view_lesson_documentation,
    confirm_lesson_official_entry_student_signature,
    get_lesson_documentation_audit_log_queryset,
    get_lesson_entry_amendment_fields,
    get_lesson_entry_amendments_queryset,
    get_lesson_status_amendment_options,
    get_student_lesson_cards_awaiting_signature,
    lock_lesson_official_entry,
    record_lesson_documentation_audit_event,
    reject_lesson_entry_amendment,
    request_lesson_entry_amendment,
    sign_lesson_official_entry_as_instructor,
    sign_lesson_official_entry_as_student,
    update_lesson_documentation,
)
from ..services.lesson_mutations import (
    cancel_school_driving_lesson,
    complete_school_driving_lesson,
    create_school_driving_lesson,
    mark_school_driving_lesson_no_show,
    record_backdated_school_driving_lesson,
    reschedule_school_driving_lesson,
)
from ..services.lesson_options import build_school_driving_lesson_options
from ..services.lessons import (
    build_lesson_serializer_context,
    expire_unconfirmed_lesson_proposals,
)
from ..services.student_calendar import build_student_course_calendar_range
from ..services.student_lesson_booking import reserve_student_course_lesson
from ..services.student_lesson_changes import (
    cancel_student_course_lesson,
    reschedule_student_course_lesson,
)
from ..services.student_lesson_portal import (
    build_student_course_lesson_slot_response,
    get_student_upcoming_driving_lessons,
    respond_to_student_course_lesson_proposal,
)
from .memberships import (
    get_school_lesson_documentation_membership,
    get_school_lesson_management_membership,
    get_school_lesson_membership,
)


def _get_request_user_agent(request):
    return request.META.get("HTTP_USER_AGENT", "")[:512]


@extend_schema(responses=LessonDocumentationOutstandingSerializer(many=True))
class SchoolLessonDocumentationOutstandingListView(APIView):
    """Read-only list of outstanding (unsigned) lesson documentation entries for a school.

    Returns entries in DRAFT or COMPLETED status where the school's documentation
    workflow is enabled.  Optionally filter by instructor UUID via ``?instructor=<uuid>``.

    This is a pure read-only projection, no LessonOfficialEntry field, status,
    signature, or retention data is mutated.
    """

    def get(self, request, school_uuid):
        membership = get_school_lesson_documentation_membership(request.user, school_uuid)
        qs = outstanding_official_entries().filter(school=membership.school)
        # A teach-only member sees only their own lessons' entries, not the
        # whole school's student PII, mirroring can_view_lesson_documentation.
        qs = apply_outstanding_documentation_scope(qs, membership)
        instructor = request.query_params.get("instructor")
        if instructor:
            try:
                uuid.UUID(str(instructor))
            except (ValueError, TypeError):
                raise DRFValidationError(
                    {"instructor": "Nieprawidłowy identyfikator instruktora."}
                ) from None
            qs = qs.filter(lesson__instructor__user__uuid=instructor)

        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request)

        # the overdue-state filter. The level is computed in
        # Python from the school's thresholds (entry_due_level) rather than
        # stored in a column, so filtering happens on the list, the overdue
        # queue is small by nature (unsigned entries) and pagination has to
        # count after the filter.
        due_level = request.query_params.get("due_level")
        if due_level:
            wanted = due_level.upper()
            allowed = {
                LessonDocumentationReminderLevel.INSTRUCTOR_OVERDUE,
                LessonDocumentationReminderLevel.MANAGER_ESCALATION,
            }
            if wanted not in allowed:
                raise DRFValidationError({"due_level": "Nieprawidłowy poziom zaległości."})
            filtered = [entry for entry in qs if entry_due_level(entry) == wanted]
            total_count = len(filtered)
            entries = filtered[offset : offset + limit]
        else:
            total_count = qs.count()
            entries = list(qs[offset : offset + limit])

        serializer = LessonDocumentationOutstandingSerializer(
            entries,
            many=True,
        )
        return Response({"count": total_count, "results": serializer.data})


@extend_schema(responses=EnrollmentDocumentationCardResponseSerializer)
class SchoolStudentDocumentationCardView(APIView):
    """Read-only aggregated lesson documentation card for one enrollment.

    The card built aggregation and sums first; this wires in the
    authoritative export-readiness validator as ``completeness``. No print
    view yet.
    """

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_lesson_documentation_membership(request.user, school_uuid)
        payload = build_enrollment_documentation_card_payload(
            membership=membership,
            enrollment_uuid=enrollment_uuid,
        )
        serializer = EnrollmentDocumentationCardResponseSerializer(
            payload,
            context={"request": request},
        )
        return Response(serializer.data)


@extend_schema(responses=DrivingLessonSerializer(many=True))
class MyUpcomingDrivingLessonListView(generics.ListAPIView):
    serializer_class = DrivingLessonSerializer

    def get_queryset(self):
        return get_student_upcoming_driving_lessons(
            student_user=self.request.user,
            limit=get_limit_query_param(self.request),
        )


@extend_schema(responses=MyCourseLessonSlotResponseSerializer)
class MyCourseLessonAvailableSlotListView(APIView):

    def get(self, request, course_uuid):
        serializer = MyCourseLessonSlotQuerySerializer(data=request.query_params)
        serializer.is_valid(raise_exception=True)
        response_serializer = MyCourseLessonSlotResponseSerializer(
            build_student_course_lesson_slot_response(
                student_user=request.user,
                course_uuid=course_uuid,
                query=serializer.validated_data,
            )
        )
        return Response(response_serializer.data)


@extend_schema(responses=MyCourseCalendarRangeResponseSerializer)
class MyCourseCalendarRangeView(APIView):

    def get(self, request, course_uuid):
        serializer = MyCourseCalendarRangeQuerySerializer(data=request.query_params)
        serializer.is_valid(raise_exception=True)
        response_serializer = MyCourseCalendarRangeResponseSerializer(
            build_student_course_calendar_range(
                student_user=request.user,
                course_uuid=course_uuid,
                query=serializer.validated_data,
            )
        )
        return Response(response_serializer.data)


@extend_schema(
    request=MyCourseLessonReservationSerializer, responses={201: DrivingLessonSerializer}
)
class MyCourseLessonReservationView(APIView):

    def post(self, request, course_uuid):
        serializer = MyCourseLessonReservationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        lesson = reserve_student_course_lesson(
            student_user=request.user,
            course_uuid=course_uuid,
            data=serializer.validated_data,
        )
        response_serializer = DrivingLessonSerializer(
            lesson,
            context={"request": request},
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(request=MyCourseLessonProposalResponseSerializer, responses=DrivingLessonSerializer)
class MyCourseLessonProposalResponseView(APIView):

    def patch(self, request, course_uuid, lesson_uuid):
        serializer = MyCourseLessonProposalResponseSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        lesson = respond_to_student_course_lesson_proposal(
            student_user=request.user,
            course_uuid=course_uuid,
            lesson_uuid=lesson_uuid,
            accepted=serializer.validated_data["accepted"],
        )

        response_serializer = DrivingLessonSerializer(
            lesson,
            context={"request": request},
        )
        return Response(response_serializer.data)


@extend_schema(request=MyCourseLessonCancelSerializer, responses=DrivingLessonSerializer)
class MyCourseLessonCancelView(APIView):

    def post(self, request, course_uuid, lesson_uuid):
        serializer = MyCourseLessonCancelSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        lesson = cancel_student_course_lesson(
            student_user=request.user,
            course_uuid=course_uuid,
            lesson_uuid=lesson_uuid,
            reason=serializer.validated_data.get("reason", ""),
        )
        response_serializer = DrivingLessonSerializer(
            lesson,
            context={"request": request},
        )
        return Response(response_serializer.data)


@extend_schema(responses=MyCourseLessonCardSerializer(many=True))
class MyCourseLessonCardListView(APIView):

    def get(self, request, course_uuid):
        entries = get_student_lesson_cards_awaiting_signature(
            student_user=request.user,
            course_uuid=course_uuid,
        )
        serializer = MyCourseLessonCardSerializer(
            entries,
            many=True,
            context={"request": request},
        )
        return Response(serializer.data)


@extend_schema(request=None, responses=MyCourseLessonCardSerializer)
class MyCourseLessonSignatureView(APIView):

    def post(self, request, course_uuid, lesson_uuid):
        official_entry = sign_lesson_official_entry_as_student(
            student_user=request.user,
            course_uuid=course_uuid,
            lesson_uuid=lesson_uuid,
        )
        serializer = MyCourseLessonCardSerializer(
            official_entry,
            context={"request": request},
        )
        return Response(serializer.data)


@extend_schema(request=MyCourseLessonRescheduleSerializer, responses=DrivingLessonSerializer)
class MyCourseLessonRescheduleView(APIView):

    def post(self, request, course_uuid, lesson_uuid):
        serializer = MyCourseLessonRescheduleSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        lesson = reschedule_student_course_lesson(
            student_user=request.user,
            course_uuid=course_uuid,
            lesson_uuid=lesson_uuid,
            data=serializer.validated_data,
        )
        response_serializer = DrivingLessonSerializer(
            lesson,
            context={"request": request},
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(responses=SchoolLessonOptionsSerializer)
class SchoolDrivingLessonOptionsView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_lesson_management_membership(request.user, school_uuid)
        category = request.query_params.get("category")
        return Response(
            build_school_driving_lesson_options(
                membership,
                category=category,
            )
        )


@extend_schema_view(
    get=extend_schema(responses=SchoolDrivingLessonListResponseSerializer),
    post=extend_schema(
        request=DrivingLessonWriteSerializer, responses={201: DrivingLessonSerializer}
    ),
)
class SchoolDrivingLessonListView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_lesson_membership(request.user, school_uuid)
        expire_unconfirmed_lesson_proposals()
        queryset = (
            get_driving_lesson_queryset()
            .filter(school=membership.school)
            .order_by("starts_at", "id")
        )
        # Scope to own lessons before search, so a teach-only member never
        # PII-searches students of lessons they do not teach.
        queryset = apply_instructor_lesson_scope(queryset, membership)
        queryset = apply_school_lesson_filters(queryset, request)

        total_count = queryset.count()
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request)
        lessons = list(queryset[offset : offset + limit])

        serializer = SchoolDrivingLessonListResponseSerializer(
            {
                "items": lessons,
                "totalCount": total_count,
            },
            context=build_lesson_serializer_context(membership),
        )
        return Response(serializer.data)

    def post(self, request, school_uuid):
        membership = get_school_lesson_management_membership(request.user, school_uuid)
        serializer = DrivingLessonWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lesson = create_school_driving_lesson(
            membership=membership,
            data=serializer.validated_data,
        )
        response_serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(
    request=DrivingLessonBackdatedCreateSerializer, responses={201: DrivingLessonSerializer}
)
class SchoolDrivingLessonBackdatedCreateView(APIView):
    """Record a lesson that already happened but was never entered.

    Gated the same way as ordinary lesson creation
    (`get_school_lesson_management_membership` = `canManageLessons`), on
    purpose: the set of people who can reach this endpoint is exactly the set
    who could already reach "Zaplanuj jazdę".
    """

    def post(self, request, school_uuid):
        membership = get_school_lesson_management_membership(request.user, school_uuid)
        serializer = DrivingLessonBackdatedCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lesson, _official_entry = record_backdated_school_driving_lesson(
            membership=membership,
            data=serializer.validated_data,
            recorded_by=request.user,
            completion_note=serializer.validated_data.get("completionNote", ""),
        )
        response_serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema_view(
    get=extend_schema(responses=DrivingLessonSerializer),
    patch=extend_schema(request=DrivingLessonWriteSerializer, responses=DrivingLessonSerializer),
)
class SchoolDrivingLessonDetailView(APIView):

    def get(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_membership(request.user, school_uuid)
        # Same scope as the list: a member who only teaches reads their
        # own lessons and nobody else's, because the payload carries student PII
        # (name, e-mail, phone). Out of scope resolves to 404, not 403 - a
        # colleague's lesson must not be confirmed to exist.
        queryset = apply_instructor_lesson_scope(
            get_driving_lesson_queryset().filter(school=membership.school),
            membership,
        )
        lesson = get_object_or_404(queryset, uuid=lesson_uuid)

        serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(serializer.data)

    def patch(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_management_membership(request.user, school_uuid)
        serializer = DrivingLessonWriteSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        lesson = reschedule_school_driving_lesson(
            membership=membership,
            lesson_uuid=lesson_uuid,
            data=serializer.validated_data,
            cancelled_by=request.user,
        )

        response_serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data)


@extend_schema_view(
    get=extend_schema(responses=LessonDocumentationResponseSerializer),
    patch=extend_schema(
        request=LessonDocumentationUpdateSerializer,
        responses=LessonDocumentationResponseSerializer,
    ),
)
class SchoolDrivingLessonDocumentationView(APIView):

    def get(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_documentation_membership(request.user, school_uuid)
        lesson = get_object_or_404(
            get_driving_lesson_queryset()
            .select_related(
                "official_entry",
                "official_entry__locked_by",
                "teaching_note",
                "teaching_note__created_by",
                "teaching_note__updated_by",
            )
            .filter(school=membership.school),
            uuid=lesson_uuid,
        )
        if not can_view_lesson_documentation(membership, lesson):
            raise PermissionDenied("Nie masz dostępu do dokumentacji tej lekcji.")

        payload = build_lesson_documentation_payload(membership=membership, lesson=lesson)
        record_lesson_documentation_audit_event(
            action=LessonDocumentationAuditAction.VIEWED,
            membership=membership,
            lesson=lesson,
            actor=request.user,
            official_entry=payload["officialEntry"],
            teaching_note=payload["teachingNote"],
            metadata={
                "teachingNoteVisible": payload["teachingNote"] is not None,
                "officialEntryVisible": payload["officialEntry"] is not None,
            },
            ip_address=get_client_ip(request),
            user_agent=_get_request_user_agent(request),
        )

        serializer = LessonDocumentationResponseSerializer(
            payload,
            context={"request": request},
        )
        return Response(serializer.data)

    def patch(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_documentation_membership(request.user, school_uuid)
        serializer = LessonDocumentationUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        response_payload = update_lesson_documentation(
            membership=membership,
            lesson_uuid=lesson_uuid,
            data=serializer.validated_data,
            updated_by=request.user,
        )
        response_serializer = LessonDocumentationResponseSerializer(
            response_payload,
            context={"request": request},
        )
        return Response(response_serializer.data)


@extend_schema_view(
    get=extend_schema(responses=LessonEntryAmendmentListSerializer),
    post=extend_schema(
        request=LessonEntryAmendmentCreateSerializer,
        responses={201: LessonEntryAmendmentSerializer},
    ),
)
class SchoolDrivingLessonDocumentationAmendmentView(APIView):

    def get(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_documentation_membership(request.user, school_uuid)
        lesson, queryset = get_lesson_entry_amendments_queryset(
            membership=membership,
            lesson_uuid=lesson_uuid,
        )
        total_count = queryset.count()
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request)
        amendments = list(queryset[offset : offset + limit])
        serializer = LessonEntryAmendmentListSerializer(
            {
                "items": amendments,
                "totalCount": total_count,
                # Same map the POST validates against, so a client cannot offer
                # a field the write would then refuse. Lesson-aware
                # `status` drops out here when this lesson's
                # current status has no correction target to offer.
                "fields": {
                    field_name: label
                    for field_name, (
                        _model_field,
                        label,
                    ) in get_lesson_entry_amendment_fields(lesson=lesson).items()
                },
                "statusOptions": [
                    {"status": target_status, "label": label}
                    for target_status, label in get_lesson_status_amendment_options(
                        lesson.status
                    ).items()
                ],
            },
            context={"request": request},
        )
        return Response(serializer.data)

    def post(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_documentation_membership(request.user, school_uuid)
        serializer = LessonEntryAmendmentCreateSerializer(
            data=request.data,
            context={"allowed_fields": get_lesson_entry_amendment_fields()},
        )
        serializer.is_valid(raise_exception=True)
        amendment = request_lesson_entry_amendment(
            membership=membership,
            lesson_uuid=lesson_uuid,
            data=serializer.validated_data,
            requested_by=request.user,
        )
        response_serializer = LessonEntryAmendmentSerializer(
            amendment,
            context={"request": request},
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(
    request=LessonEntryAmendmentResolutionSerializer,
    responses=LessonEntryAmendmentSerializer,
)
class SchoolDrivingLessonDocumentationAmendmentApproveView(APIView):

    def post(self, request, school_uuid, lesson_uuid, amendment_uuid):
        membership = get_school_lesson_documentation_membership(request.user, school_uuid)
        serializer = LessonEntryAmendmentResolutionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        amendment = approve_lesson_entry_amendment(
            membership=membership,
            lesson_uuid=lesson_uuid,
            amendment_uuid=amendment_uuid,
            data=serializer.validated_data,
            resolved_by=request.user,
        )
        response_serializer = LessonEntryAmendmentSerializer(
            amendment,
            context={"request": request},
        )
        return Response(response_serializer.data, status=status.HTTP_200_OK)


@extend_schema(
    request=LessonEntryAmendmentResolutionSerializer,
    responses=LessonEntryAmendmentSerializer,
)
class SchoolDrivingLessonDocumentationAmendmentRejectView(APIView):

    def post(self, request, school_uuid, lesson_uuid, amendment_uuid):
        membership = get_school_lesson_documentation_membership(request.user, school_uuid)
        serializer = LessonEntryAmendmentResolutionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        amendment = reject_lesson_entry_amendment(
            membership=membership,
            lesson_uuid=lesson_uuid,
            amendment_uuid=amendment_uuid,
            data=serializer.validated_data,
            resolved_by=request.user,
        )
        response_serializer = LessonEntryAmendmentSerializer(
            amendment,
            context={"request": request},
        )
        return Response(response_serializer.data, status=status.HTTP_200_OK)


@extend_schema(responses=LessonDocumentationAuditLogListSerializer)
class SchoolDrivingLessonDocumentationAuditLogView(APIView):

    def get(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_documentation_membership(request.user, school_uuid)
        queryset = get_lesson_documentation_audit_log_queryset(
            membership=membership,
            lesson_uuid=lesson_uuid,
        )
        total_count = queryset.count()
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request)
        audit_logs = list(queryset[offset : offset + limit])
        serializer = LessonDocumentationAuditLogListSerializer(
            {
                "items": audit_logs,
                "totalCount": total_count,
            },
            context={"request": request},
        )
        return Response(serializer.data)


@extend_schema(responses=LessonDocumentationExportPayloadSerializer)
class SchoolDrivingLessonDocumentationExportView(APIView):

    def get(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_documentation_membership(request.user, school_uuid)
        serializer = LessonDocumentationExportQuerySerializer(data=request.query_params)
        serializer.is_valid(raise_exception=True)
        payload = build_lesson_documentation_export_payload(
            membership=membership,
            lesson_uuid=lesson_uuid,
            exported_by=request.user,
        )
        record_lesson_documentation_audit_event(
            action=LessonDocumentationAuditAction.OFFICIAL_ENTRY_EXPORTED,
            membership=membership,
            lesson=payload["lesson"],
            actor=request.user,
            official_entry=payload["officialEntry"],
            metadata={
                "format": serializer.validated_data["format"],
                "containsTeachingNotes": False,
                "containsPrivateNotes": False,
                "amendmentCount": payload["auditMetadata"]["amendmentCount"],
            },
            ip_address=get_client_ip(request),
            user_agent=_get_request_user_agent(request),
        )
        response_serializer = LessonDocumentationExportPayloadSerializer(
            payload,
            context={"request": request},
        )
        return Response(response_serializer.data, status=status.HTTP_200_OK)


@extend_schema(
    request=LessonOfficialEntrySignatureSerializer,
    responses=LessonDocumentationResponseSerializer,
)
class SchoolDrivingLessonInstructorSignatureView(APIView):

    def post(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_documentation_membership(request.user, school_uuid)
        serializer = LessonOfficialEntrySignatureSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        response_payload = sign_lesson_official_entry_as_instructor(
            membership=membership,
            lesson_uuid=lesson_uuid,
            signature_method=serializer.validated_data["signatureMethod"],
            signed_by=request.user,
        )
        response_serializer = LessonDocumentationResponseSerializer(
            response_payload,
            context={"request": request},
        )
        return Response(response_serializer.data, status=status.HTTP_200_OK)


@extend_schema(
    request=LessonOfficialEntrySignatureSerializer,
    responses=LessonDocumentationResponseSerializer,
)
class SchoolDrivingLessonStudentSignatureView(APIView):

    def post(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_documentation_membership(request.user, school_uuid)
        serializer = LessonOfficialEntrySignatureSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        response_payload = confirm_lesson_official_entry_student_signature(
            membership=membership,
            lesson_uuid=lesson_uuid,
            signature_method=serializer.validated_data["signatureMethod"],
            confirmed_by=request.user,
        )
        response_serializer = LessonDocumentationResponseSerializer(
            response_payload,
            context={"request": request},
        )
        return Response(response_serializer.data, status=status.HTTP_200_OK)


@extend_schema(request=None, responses=LessonDocumentationResponseSerializer)
class SchoolDrivingLessonDocumentationLockView(APIView):

    def post(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_documentation_membership(request.user, school_uuid)
        response_payload = lock_lesson_official_entry(
            membership=membership,
            lesson_uuid=lesson_uuid,
            locked_by=request.user,
        )
        response_serializer = LessonDocumentationResponseSerializer(
            response_payload,
            context={"request": request},
        )
        return Response(response_serializer.data, status=status.HTTP_200_OK)


@extend_schema(request=DrivingLessonCancelSerializer, responses=DrivingLessonSerializer)
class SchoolDrivingLessonCancelView(APIView):

    def post(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_management_membership(request.user, school_uuid)
        serializer = DrivingLessonCancelSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lesson = cancel_school_driving_lesson(
            membership=membership,
            lesson_uuid=lesson_uuid,
            reason=serializer.validated_data["reason"],
            cancelled_by=request.user,
        )

        response_serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data)


@extend_schema(request=DrivingLessonCompleteSerializer, responses=DrivingLessonSerializer)
class SchoolDrivingLessonCompleteView(APIView):

    def post(self, request, school_uuid, lesson_uuid):
        # Closing a lesson is the instructor's own job, so the coarse gate is
        # `lessons:view` and the authoritative check is per-object, inside
        # `complete_school_driving_lesson`: whoever taught the lesson may close
        # it, anyone else needs `canManageLessons`. Gating the route on
        # `lessons:manage` locked out exactly the role the settlements tab is
        # documented for - the button rendered and the request answered 403.
        membership = get_school_lesson_membership(request.user, school_uuid)
        serializer = DrivingLessonCompleteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lesson = complete_school_driving_lesson(
            membership=membership,
            lesson_uuid=lesson_uuid,
            completed_by=request.user,
            completion_note=serializer.validated_data.get("completionNote", ""),
        )

        response_serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data)


@extend_schema(request=DrivingLessonNoShowSerializer, responses=DrivingLessonSerializer)
class SchoolDrivingLessonNoShowView(APIView):

    def post(self, request, school_uuid, lesson_uuid):
        # Same reasoning as completion: the instructor standing at the meeting
        # point is the one who knows nobody came. `mark_school_driving_lesson_no_show`
        # keeps the per-object check.
        membership = get_school_lesson_membership(request.user, school_uuid)
        serializer = DrivingLessonNoShowSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lesson = mark_school_driving_lesson_no_show(
            membership=membership,
            lesson_uuid=lesson_uuid,
            marked_by=request.user,
            note=serializer.validated_data.get("note", ""),
        )

        response_serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data)
