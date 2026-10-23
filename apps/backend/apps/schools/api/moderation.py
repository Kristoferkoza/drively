"""Content reporting and the Drively-internal moderation queue.

Reporting never touches the target itself, and the queue is gated on ``IsContentModerator`` rather than a school capability: the reported school's staff must not resolve reports about themselves.
"""

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.permissions import HasStaffPermission
from apps.common.query_serializers import read_query
from apps.common.throttling import AtomicScopedRateThrottle

from ..presenters.course_chat import is_student_message
from ..selectors.course_chat import get_staff_chat_enrollments
from ..selectors.moderation import get_content_reports
from ..selectors.reviews import get_public_review
from ..selectors.students import get_user_course_enrollments
from ..serializers.moderation import (
    ContentReportAdminSerializer,
    ContentReportCreateSerializer,
    ContentReportResolveSerializer,
    ContentReportSerializer,
)
from ..serializers.queries import ContentReportAdminListQuerySerializer
from ..services.moderation import resolve_content_report
from .memberships import get_school_chat_membership

# One shared budget across every report surface (review, own chat, staff chat):
# the concern is one account flooding the moderation queue, not any single
# surface, so the scopes are not split per view (security review).
CONTENT_REPORT_THROTTLE_SCOPE = "content_report"

CONTENT_MODERATION_PERMISSION = "schools.manage_content_moderation"


class IsContentModerator(HasStaffPermission):
    """Staff who may read and resolve the content-moderation queue.

    A school's own staff, however senior, never reach reports filed about it.
    """

    required_permission = CONTENT_MODERATION_PERMISSION


def _get_student_course_enrollment(request, course_uuid):
    return get_object_or_404(get_user_course_enrollments(request.user), uuid=course_uuid)


def _get_staff_course_enrollment(request, school_uuid, enrollment_uuid):
    membership = get_school_chat_membership(request.user, school_uuid)
    return get_object_or_404(get_staff_chat_enrollments(membership), uuid=enrollment_uuid)


def _create_report(request, content_object):
    serializer = ContentReportCreateSerializer(
        data=request.data,
        context={"request": request, "content_object": content_object},
    )
    serializer.is_valid(raise_exception=True)
    report = serializer.save()
    return Response(ContentReportSerializer(report).data, status=status.HTTP_201_CREATED)


@extend_schema(request=ContentReportCreateSerializer, responses={201: ContentReportSerializer})
class ReviewReportCreateView(APIView):
    """Any signed-in user may report a review they can see, not only its author."""

    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = CONTENT_REPORT_THROTTLE_SCOPE

    def post(self, request, review_uuid):
        review = get_object_or_404(get_public_review(review_uuid))
        return _create_report(request, review)


@extend_schema(request=ContentReportCreateSerializer, responses={201: ContentReportSerializer})
class MyCourseChatMessageReportCreateView(APIView):
    """Student side: report a message received in their own course thread."""

    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = CONTENT_REPORT_THROTTLE_SCOPE

    def post(self, request, course_uuid, message_uuid):
        enrollment = _get_student_course_enrollment(request, course_uuid)
        message = get_object_or_404(enrollment.chat_messages, uuid=message_uuid)
        # A learner reports what the school sent, as the staff side reports only the learner.
        if is_student_message(message, enrollment):
            raise ValidationError(
                "Do moderacji zgłasza się wiadomości od szkoły, nie własne.",
                code="own_message_not_reportable",
            )
        return _create_report(request, message)


@extend_schema(request=ContentReportCreateSerializer, responses={201: ContentReportSerializer})
class SchoolCourseChatMessageReportCreateView(APIView):
    """Staff side: report a learner's message in a course thread they can access."""

    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = CONTENT_REPORT_THROTTLE_SCOPE

    def post(self, request, school_uuid, enrollment_uuid, message_uuid):
        enrollment = _get_staff_course_enrollment(request, school_uuid, enrollment_uuid)
        message = get_object_or_404(enrollment.chat_messages, uuid=message_uuid)
        # A colleague's message is the school's own matter, not the platform's.
        if not is_student_message(message, enrollment):
            raise ValidationError(
                "Do moderacji zgłasza się tylko wiadomości kursanta, nie osób z zespołu szkoły.",
                code="staff_message_not_reportable",
            )
        return _create_report(request, message)


@extend_schema(responses=ContentReportAdminSerializer)
class ContentReportAdminListView(generics.ListAPIView):
    permission_classes = (IsContentModerator,)
    serializer_class = ContentReportAdminSerializer

    def get_queryset(self):
        queryset = get_content_reports()
        query = read_query(ContentReportAdminListQuerySerializer, self.request)
        status_filter = (query.get("status") or "").strip().upper()
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        return queryset[: query["limit"]]


@extend_schema(
    request=ContentReportResolveSerializer, responses={200: ContentReportAdminSerializer}
)
class ContentReportAdminResolveView(APIView):
    permission_classes = (IsContentModerator,)

    def post(self, request, report_uuid):
        report = get_object_or_404(get_content_reports(), uuid=report_uuid)
        serializer = ContentReportResolveSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        resolved_report = resolve_content_report(
            report=report,
            resolved_by=request.user,
            resolution_note=serializer.validated_data["resolution_note"],
            hide_content=serializer.validated_data["hideContent"],
        )
        return Response(ContentReportAdminSerializer(resolved_report).data)
