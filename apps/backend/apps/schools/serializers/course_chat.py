"""Course chat API serializers (student <-> school)."""

from rest_framework import serializers

from ..services.course_chat import COURSE_CHAT_MESSAGE_MAX_LENGTH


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


class SchoolCourseChatResponseSerializer(MyCourseChatResponseSerializer):
    # Staff only: a learner who never signed in reads none of these messages.
    studentAccountActivated = serializers.BooleanField()


class CourseChatSendSerializer(serializers.Serializer):
    body = serializers.CharField(max_length=COURSE_CHAT_MESSAGE_MAX_LENGTH)


class SchoolChatThreadSerializer(serializers.Serializer):
    enrollmentUuid = serializers.UUIDField()
    studentName = serializers.CharField()
    courseLabel = serializers.CharField(allow_blank=True)
    category = serializers.CharField()
    lastMessageBody = serializers.CharField(allow_null=True, allow_blank=True)
    lastMessageAt = serializers.DateTimeField()
    lastMessageIsOwn = serializers.BooleanField()
    unreadCount = serializers.IntegerField(min_value=0)
    # The learner wrote last; reading the thread does not clear it, only a reply does.
    awaitingReply = serializers.BooleanField()


__all__ = [
    "CourseChatMessageSerializer",
    "CourseChatSendSerializer",
    "MyCourseChatResponseSerializer",
    "SchoolChatThreadSerializer",
    "SchoolCourseChatResponseSerializer",
]
