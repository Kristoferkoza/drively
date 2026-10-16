from django.utils import timezone
from rest_framework import serializers

from apps.common.date_fields import BoundedDateTimeField

from ..models import SchoolAnnouncement, SchoolAnnouncementVisibility
from ..presenters.users import get_user_display_name


class SchoolAnnouncementSerializer(serializers.ModelSerializer):
    date = serializers.DateTimeField(source="published_at")
    authorName = serializers.SerializerMethodField()
    editedAt = serializers.DateTimeField(source="edited_at", allow_null=True)
    preview = serializers.SerializerMethodField()

    class Meta:
        model = SchoolAnnouncement
        fields = (
            "uuid",
            "title",
            "content",
            "date",
            "pinned",
            "visibility",
            "authorName",
            "editedAt",
            "preview",
        )

    def get_authorName(self, announcement) -> str:
        if announcement.author_id:
            return get_user_display_name(announcement.author)
        return "Nieznany autor"

    def get_preview(self, announcement) -> str:
        return announcement.content[:180]


class SchoolAnnouncementWriteSerializer(serializers.ModelSerializer):
    publishedAt = BoundedDateTimeField(
        source="published_at",
        required=False,
        allow_null=True,
    )
    visibility = serializers.ChoiceField(
        choices=SchoolAnnouncementVisibility.choices,
        required=False,
    )

    class Meta:
        model = SchoolAnnouncement
        fields = ("title", "content", "pinned", "visibility", "publishedAt")
        extra_kwargs = {
            "title": {"min_length": 10, "max_length": 150},
            "content": {"min_length": 10, "max_length": 1000},
            "pinned": {"required": False},
        }

    def validate_publishedAt(self, value):
        return value or timezone.now()
