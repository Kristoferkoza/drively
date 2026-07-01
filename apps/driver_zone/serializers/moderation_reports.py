from rest_framework import serializers

from apps.driver_zone.choices import (
    DriverZoneContentReportReason,
    DriverZoneContentReportStatus,
    DriverZoneModerationAction,
)
from apps.driver_zone.models import (
    DriverZoneContentReport,
    DriverZonePost,
)


class DriverZoneContentReportSerializer(serializers.Serializer):
    reason = serializers.ChoiceField(choices=DriverZoneContentReportReason.choices)
    note = serializers.CharField(
        max_length=500,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )


class DriverZoneContentReportResponseSerializer(serializers.Serializer):
    isReportedByMe = serializers.BooleanField()
    reportCount = serializers.IntegerField(min_value=0)
    wasAutoHidden = serializers.BooleanField()


class DriverZoneModerationResolveSerializer(serializers.Serializer):
    action = serializers.ChoiceField(choices=DriverZoneModerationAction.choices)
    note = serializers.CharField(
        max_length=500,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )


class DriverZoneModerationReportSerializer(serializers.ModelSerializer):
    userEmail = serializers.EmailField(source="user.email")
    reasonLabel = serializers.CharField(source="get_reason_display")
    statusLabel = serializers.CharField(source="get_status_display")
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = DriverZoneContentReport
        fields = (
            "reason",
            "reasonLabel",
            "status",
            "statusLabel",
            "note",
            "userEmail",
            "createdAt",
            "updatedAt",
        )


class DriverZoneModerationPostSerializer(serializers.ModelSerializer):
    kindLabel = serializers.CharField(source="get_kind_display")
    statusLabel = serializers.CharField(source="get_status_display")
    authorName = serializers.SerializerMethodField()
    organizationName = serializers.CharField(
        source="organization_name",
        allow_blank=True,
    )
    licenseCategory = serializers.CharField(
        source="license_category",
        allow_blank=True,
    )
    reportCount = serializers.IntegerField(source="report_count")
    viewCount = serializers.IntegerField(source="view_count")
    ctaClickCount = serializers.IntegerField(source="cta_click_count")
    moderationNote = serializers.CharField(source="moderation_note", allow_blank=True)
    publishedAt = serializers.DateTimeField(source="published_at", allow_null=True)
    updatedAt = serializers.DateTimeField(source="updated_at")
    latestReports = serializers.SerializerMethodField()

    class Meta:
        model = DriverZonePost
        fields = (
            "uuid",
            "kind",
            "kindLabel",
            "status",
            "statusLabel",
            "title",
            "excerpt",
            "authorName",
            "organizationName",
            "city",
            "licenseCategory",
            "reportCount",
            "viewCount",
            "ctaClickCount",
            "moderationNote",
            "publishedAt",
            "updatedAt",
            "latestReports",
        )

    def get_authorName(self, post):
        if post.author_name:
            return post.author_name

        if post.author_id:
            full_name = post.author.get_full_name().strip()
            return full_name or post.author.email

        return "Zespół Drivingo"

    def get_latestReports(self, post):
        reports = (
            post.content_reports.filter(status=DriverZoneContentReportStatus.OPEN)
            .select_related("user")
            .order_by("-updated_at")[:5]
        )
        return DriverZoneModerationReportSerializer(reports, many=True).data


class DriverZoneModerationQueueResponseSerializer(serializers.Serializer):
    items = DriverZoneModerationPostSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
