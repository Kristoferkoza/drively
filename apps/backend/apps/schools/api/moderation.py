"""Content reporting (D1) and the Drively-internal moderation queue.

Reporting a review or a chat message never touches the target itself (that is
the whole point of a report, versus school staff hiding their own reviews).
The queue that reads reports is gated on ``IsContentModerator``, never on a
school capability: the reported school's own staff must not be able to see or
resolve reports about themselves.
"""

from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import generics, status
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param
from apps.common.throttling import AtomicScopedRateThrottle

from ..models import ContentReport, SchoolReview, SchoolReviewStatus
from ..selectors.students import get_user_course_enrollments
from ..serializers.moderation import (
    ContentReportAdminSerializer,
    ContentReportCreateSerializer,
    ContentReportResolveSerializer,
    ContentReportSerializer,
)
from ..services.course_chat import get_staff_chat_enrollments
from ..services.moderation import resolve_content_report
from .memberships import get_school_chat_membership

# One shared budget across every report surface (review, own chat, staff chat):
# the concern is one account flooding the moderation queue, not any single
# surface, so the scopes are not split per view (QA-STORE-005 security review).
CONTENT_REPORT_THROTTLE_SCOPE = "content_report"

CONTENT_MODERATION_PERMISSION = "schools.manage_content_moderation"


class IsContentModerator(IsAdminUser):
    """Staff who may read and resolve the content-moderation queue.

    Narrows the blanket ``is_staff`` gate the same way ``IsPaymentAdmin`` does:
    a request must also hold ``manage_content_moderation``, so a school's own
    staff (however senior) can never reach reports filed about their school.
    """

    def has_permission(self, request, view):
        return super().has_permission(request, view) and request.user.has_perm(
            CONTENT_MODERATION_PERMISSION
        )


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
        review = get_object_or_404(
            SchoolReview.objects.filter(status=SchoolReviewStatus.PUBLIC),
            uuid=review_uuid,
        )
        return _create_report(request, review)


@extend_schema(request=ContentReportCreateSerializer, responses={201: ContentReportSerializer})
class MyCourseChatMessageReportCreateView(APIView):
    """Student side: report a message received in their own course thread."""

    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = CONTENT_REPORT_THROTTLE_SCOPE

    def post(self, request, course_uuid, message_uuid):
        enrollment = _get_student_course_enrollment(request, course_uuid)
        message = get_object_or_404(enrollment.chat_messages, uuid=message_uuid)
        return _create_report(request, message)


@extend_schema(request=ContentReportCreateSerializer, responses={201: ContentReportSerializer})
class SchoolCourseChatMessageReportCreateView(APIView):
    """Staff side: report a message received in a course thread they can access."""

    throttle_classes = (AtomicScopedRateThrottle,)
    throttle_scope = CONTENT_REPORT_THROTTLE_SCOPE

    def post(self, request, school_uuid, enrollment_uuid, message_uuid):
        enrollment = _get_staff_course_enrollment(request, school_uuid, enrollment_uuid)
        message = get_object_or_404(enrollment.chat_messages, uuid=message_uuid)
        return _create_report(request, message)


@extend_schema(responses=ContentReportAdminSerializer)
class ContentReportAdminListView(generics.ListAPIView):
    permission_classes = (IsContentModerator,)
    serializer_class = ContentReportAdminSerializer

    def get_queryset(self):
        queryset = ContentReport.objects.select_related("reporter", "resolved_by", "content_type")
        status_filter = (self.request.query_params.get("status") or "").strip().upper()
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        # Unbounded otherwise: nothing stops an ordinary user from filing enough
        # reports (SEC-02-style) to make the moderator's only queue view slow to
        # render (QA-STORE-005 security review).
        limit = get_limit_query_param(self.request, default=100, max_value=300)
        return queryset[:limit]


@extend_schema(
    request=ContentReportResolveSerializer, responses={200: ContentReportAdminSerializer}
)
class ContentReportAdminResolveView(APIView):
    permission_classes = (IsContentModerator,)

    def post(self, request, report_uuid):
        report = get_object_or_404(ContentReport, uuid=report_uuid)
        serializer = ContentReportResolveSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        resolved_report = resolve_content_report(
            report=report,
            resolved_by=request.user,
            resolution_note=serializer.validated_data["resolution_note"],
            hide_content=serializer.validated_data["hideContent"],
        )
        return Response(ContentReportAdminSerializer(resolved_report).data)
