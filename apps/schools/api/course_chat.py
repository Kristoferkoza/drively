from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..selectors.students import get_user_course_enrollments
from ..serializers.course_chat import (
    CourseChatMessageSerializer,
    CourseChatSendSerializer,
    MyCourseChatResponseSerializer,
)
from ..services.course_chat import (
    build_course_chat_message_payload,
    get_course_chat_payload,
    mark_course_chat_read,
    send_course_chat_message,
)


def _get_student_course_enrollment(request, course_uuid):
    # Ten sam selektor co MyCourseEnrollmentDetailView - odczyt watku ma dzialac
    # tez dla kursu nieaktywnego (get_user_active_course_or_404 by go odrzucil).
    return get_object_or_404(get_user_course_enrollments(request.user), uuid=course_uuid)


class MyCourseChatView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, course_uuid):
        enrollment = _get_student_course_enrollment(request, course_uuid)
        payload = get_course_chat_payload(enrollment=enrollment, user=request.user)
        return Response(MyCourseChatResponseSerializer(payload).data)


class MyCourseChatMessageCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, course_uuid):
        enrollment = _get_student_course_enrollment(request, course_uuid)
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


class MyCourseChatReadView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, course_uuid):
        enrollment = _get_student_course_enrollment(request, course_uuid)
        mark_course_chat_read(enrollment=enrollment, user=request.user)
        return Response(status=status.HTTP_204_NO_CONTENT)
