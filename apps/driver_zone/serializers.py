from rest_framework import serializers

from apps.driver_zone.choices import DriverZonePostKind
from apps.driver_zone.models import DriverZonePost


class DriverZonePostSerializer(serializers.ModelSerializer):
    kindLabel = serializers.CharField(source="get_kind_display")
    authorName = serializers.SerializerMethodField()
    organizationName = serializers.CharField(source="organization_name", allow_blank=True)
    sourceLabel = serializers.CharField(source="source_label", allow_blank=True)
    sourceUrl = serializers.URLField(source="source_url", allow_blank=True)
    externalUrl = serializers.URLField(source="external_url", allow_blank=True)
    publishedAt = serializers.DateTimeField(source="published_at", allow_null=True)

    class Meta:
        model = DriverZonePost
        fields = (
            "uuid",
            "kind",
            "kindLabel",
            "title",
            "excerpt",
            "content",
            "authorName",
            "organizationName",
            "sourceLabel",
            "sourceUrl",
            "externalUrl",
            "city",
            "publishedAt",
        )

    def get_authorName(self, post):
        if post.author_name:
            return post.author_name

        if post.author_id:
            full_name = post.author.get_full_name().strip()
            return full_name or post.author.email

        return "Zespół Drively"


class DriverZonePostListResponseSerializer(serializers.Serializer):
    items = DriverZonePostSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)


class DriverZonePostKindSerializer(serializers.Serializer):
    value = serializers.CharField()
    label = serializers.CharField()


class DriverZonePostKindListSerializer(serializers.Serializer):
    items = DriverZonePostKindSerializer(many=True)


def get_driver_zone_kind_payload():
    return [
        {"value": kind.value, "label": kind.label}
        for kind in DriverZonePostKind
    ]
