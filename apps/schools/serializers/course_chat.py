"""Serializery API czatu kursu (kursant <-> szkola)."""

from ..services.course_chat import COURSE_CHAT_MESSAGE_MAX_LENGTH
from .common import serializers


class CourseChatMessageSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    body = serializers.CharField()
    senderName = serializers.CharField()
    senderRole = serializers.CharField()
    isOwn = serializers.BooleanField()
    createdAt = serializers.DateTimeField()


class MyCourseChatResponseSerializer(serializers.Serializer):
    messages = CourseChatMessageSerializer(many=True)
    unreadCount = serializers.IntegerField(min_value=0)
    canSend = serializers.BooleanField()
    courseLabel = serializers.CharField(allow_blank=True)
    category = serializers.CharField()
    schoolName = serializers.CharField()
    studentName = serializers.CharField()


class CourseChatSendSerializer(serializers.Serializer):
    body = serializers.CharField(max_length=COURSE_CHAT_MESSAGE_MAX_LENGTH)


__all__ = [
    "CourseChatMessageSerializer",
    "CourseChatSendSerializer",
    "MyCourseChatResponseSerializer",
]
