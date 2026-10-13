from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.exceptions import ValidationError as DRFValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.query_serializers import PagedQuerySerializer, read_query
from apps.users.serializers.common import get_client_ip

from ..models import LessonDocumentationAuditAction, LessonDocumentationReminderLevel
from ..selectors.lesson_documentation import (
    OVERDUE_DUE_FILTER,
    entry_due_level,
    entry_is_overdue,
    outstanding_official_entries,
)
from ..selectors.lessons import (
    get_driving_lesson_queryset,
)
from ..serializers.lesson_documentation import (
    LessonDocumentationResponseSerializer,
    LessonDocumentationUpdateSerializer,
    LessonOfficialEntrySignatureSerializer,
)
from ..serializers.lesson_documentation_export import (
    EnrollmentDocumentationCardResponseSerializer,
    LessonDocumentationAuditLogListSerializer,
    LessonDocumentationExportPayloadSerializer,
    LessonDocumentationExportQuerySerializer,
)
from ..serializers.lesson_documentation_outstanding import LessonDocumentationOutstandingSerializer
from ..serializers.queries import (
    OutstandingDocumentationQuerySerializer,
)
from ..services.lesson_documentation import (
    apply_outstanding_documentation_scope,
    build_enrollment_documentation_card_payload,
    build_lesson_documentation_export_payload,
    build_lesson_documentation_payload,
    collapse_consecutive_views,
    confirm_lesson_official_entry_student_signature,
    get_lesson_documentation_audit_log_queryset,
    lock_lesson_official_entry,
    record_lesson_documentation_audit_event,
    require_lesson_documentation_access,
    sign_lesson_official_entry_as_instructor,
    update_lesson_documentation,
)
from .memberships import (
    get_school_lesson_documentation_membership,
)


def _get_request_user_agent(request):
    return request.META.get("HTTP_USER_AGENT", "")[:512]


@extend_schema(responses=LessonDocumentationOutstandingSerializer(many=True))
class SchoolLessonDocumentationOutstandingListView(APIView):
    """Read-only list of outstanding (unsigned) lesson documentation entries.

    A pure projection: nothing about the entry, its signatures or its retention moves.
    """

    def get(self, request, school_uuid):
        membership = get_school_lesson_documentation_membership(request.user, school_uuid)
        qs = outstanding_official_entries().filter(school=membership.school)
        # A teach-only member sees only their own lessons' entries, not the
        # whole school's student PII, mirroring can_view_lesson_documentation.
        qs = apply_outstanding_documentation_scope(qs, membership)
        query = read_query(OutstandingDocumentationQuerySerializer, request)
        instructor = query.get("instructor")
        if instructor:
            qs = qs.filter(lesson__instructor__user__uuid=instructor)

        offset, limit = query["offset"], query["limit"]

        # The level is computed from the school's thresholds rather than stored,
        # so the filter runs on the list and pagination counts after it.
        due_level = query.get("dueLevel")
        if due_level:
            wanted = due_level.upper()
            allowed = {
                LessonDocumentationReminderLevel.INSTRUCTOR_OVERDUE,
                LessonDocumentationReminderLevel.MANAGER_ESCALATION,
            }
            if wanted == OVERDUE_DUE_FILTER:
                filtered = [entry for entry in qs if entry_is_overdue(entry)]
            elif wanted in allowed:
                filtered = [entry for entry in qs if entry_due_level(entry) == wanted]
            else:
                raise DRFValidationError(
                    {"due_level": "Nieprawidłowy poziom zaległości."}, code="invalid_due_level"
                )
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

    ``completeness`` is the export-readiness validator rather than a second sum. Every read is one access-log event on the enrollment, the print page and each archive included.
    """

    def get(self, request, school_uuid, enrollment_uuid):
        membership = get_school_lesson_documentation_membership(request.user, school_uuid)
        payload = build_enrollment_documentation_card_payload(
            membership=membership,
            enrollment_uuid=enrollment_uuid,
        )
        record_lesson_documentation_audit_event(
            action=LessonDocumentationAuditAction.ENROLLMENT_CARD_VIEWED,
            membership=membership,
            enrollment=payload["enrollment"],
            actor=request.user,
            metadata={"entryCount": payload["totals"]["entryCount"]},
            ip_address=get_client_ip(request),
            user_agent=_get_request_user_agent(request),
        )
        serializer = EnrollmentDocumentationCardResponseSerializer(
            payload,
            context={"request": request},
        )
        return Response(serializer.data)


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
        require_lesson_documentation_access(membership, lesson)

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


@extend_schema(responses=LessonDocumentationAuditLogListSerializer)
class SchoolDrivingLessonDocumentationAuditLogView(APIView):

    def get(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_documentation_membership(request.user, school_uuid)
        queryset = get_lesson_documentation_audit_log_queryset(
            membership=membership,
            lesson_uuid=lesson_uuid,
        )
        # Collapsed before paging, so the count and the pages are of what the history shows.
        entries = collapse_consecutive_views(list(queryset))
        query = read_query(PagedQuerySerializer, request)
        offset, limit = query["offset"], query["limit"]
        serializer = LessonDocumentationAuditLogListSerializer(
            {
                "items": entries[offset : offset + limit],
                "totalCount": len(entries),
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
