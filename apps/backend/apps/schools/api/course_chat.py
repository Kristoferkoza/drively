from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from ..presenters.course_chat import build_course_chat_message_payload
from ..selectors.course_chat import (
    get_course_chat_payload,
    get_school_chat_threads,
    get_staff_chat_enrollments,
)
from ..selectors.students import get_user_course_enrollments
from ..serializers.course_chat import (
    CourseChatMessageSerializer,
    CourseChatSendSerializer,
    MyCourseChatResponseSerializer,
    SchoolChatThreadSerializer,
    SchoolCourseChatResponseSerializer,
)
from ..services.course_chat import mark_course_chat_read, send_course_chat_message
from .memberships import get_school_chat_membership


def _send_message(request, enrollment):
    serializer = CourseChatSendSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)

    message = send_course_chat_message(
        enrollment=enrollment,
        sender=request.user,
        body=serializer.validated_data["body"],
    )
    payload = build_course_chat_message_payload(message, enrollment, request.user)
    return Response(
        CourseChatMessageSerializer(payload).data,
        status=status.HTTP_201_CREATED,
    )


def _mark_read(request, enrollment):
    mark_course_chat_read(enrollment=enrollment, user=request.user)
    return Response(status=status.HTTP_204_NO_CONTENT)


def _get_student_course_enrollment(request, course_uuid):
    # Same selector as MyCourseEnrollmentDetailView - reading the thread must also
    # work for an inactive course (get_user_active_course_or_404 would reject it).
    return get_object_or_404(get_user_course_enrollments(request.user), uuid=course_uuid)


@extend_schema(responses=MyCourseChatResponseSerializer)
class MyCourseChatView(APIView):

    def get(self, request, course_uuid):
        enrollment = _get_student_course_enrollment(request, course_uuid)
        payload = get_course_chat_payload(enrollment=enrollment, user=request.user)
        return Response(MyCourseChatResponseSerializer(payload).data)


@extend_schema(request=CourseChatSendSerializer, responses={201: CourseChatMessageSerializer})
class MyCourseChatMessageCreateView(APIView):

    def post(self, request, course_uuid):
        return _send_message(request, _get_student_course_enrollment(request, course_uuid))


@extend_schema(request=None, responses={204: None})
class MyCourseChatReadView(APIView):

    def post(self, request, course_uuid):
        return _mark_read(request, _get_student_course_enrollment(request, course_uuid))


def _get_staff_course_enrollment(request, school_uuid, enrollment_uuid):
    # Thread always through get_staff_chat_enrollments - an unassigned instructor
    # without canManageStudents automatically gets a 404 (the queryset just skips it).
    membership = get_school_chat_membership(request.user, school_uuid)
    return get_object_or_404(get_staff_chat_enrollments(membership), uuid=enrollment_uuid)


@extend_schema(responses=SchoolChatThreadSerializer(many=True))
class SchoolChatThreadListView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_chat_membership(request.user, school_uuid)
        threads = get_school_chat_threads(membership)
        return Response({"threads": SchoolChatThreadSerializer(threads, many=True).data})


@extend_schema(responses=SchoolCourseChatResponseSerializer)
class SchoolCourseChatView(APIView):

    def get(self, request, school_uuid, enrollment_uuid):
        enrollment = _get_staff_course_enrollment(request, school_uuid, enrollment_uuid)
        payload = get_course_chat_payload(enrollment=enrollment, user=request.user)
        payload["studentAccountActivated"] = enrollment.user.account_in_use
        return Response(SchoolCourseChatResponseSerializer(payload).data)


@extend_schema(request=CourseChatSendSerializer, responses={201: CourseChatMessageSerializer})
class SchoolCourseChatMessageCreateView(APIView):

    def post(self, request, school_uuid, enrollment_uuid):
        return _send_message(
            request, _get_staff_course_enrollment(request, school_uuid, enrollment_uuid)
        )


@extend_schema(request=None, responses={204: None})
class SchoolCourseChatReadView(APIView):

    def post(self, request, school_uuid, enrollment_uuid):
        return _mark_read(
            request, _get_staff_course_enrollment(request, school_uuid, enrollment_uuid)
        )
