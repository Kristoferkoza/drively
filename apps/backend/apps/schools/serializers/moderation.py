from rest_framework import serializers

from ..models import ContentReportReason
from ..presenters.moderation import describe_content_report_target
from ..services.moderation import create_content_report


class ContentReportSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    reason = serializers.CharField()
    reasonLabel = serializers.SerializerMethodField()
    status = serializers.CharField()
    statusLabel = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")

    def get_reasonLabel(self, instance) -> str:
        return instance.get_reason_display()

    def get_statusLabel(self, instance) -> str:
        return instance.get_status_display()


class ContentReportCreateSerializer(serializers.Serializer):
    reason = serializers.ChoiceField(choices=ContentReportReason.choices)
    note = serializers.CharField(allow_blank=True, max_length=1000, required=False, default="")

    def create(self, validated_data):
        return create_content_report(
            content_object=self.context["content_object"],
            reporter=self.context["request"].user,
            reason=validated_data["reason"],
            note=validated_data.get("note", ""),
        )

    def to_representation(self, instance):
        return ContentReportSerializer(instance).data


class ContentReportAdminSerializer(ContentReportSerializer):
    note = serializers.CharField()
    reporterName = serializers.SerializerMethodField()
    targetType = serializers.SerializerMethodField()
    targetTypeLabel = serializers.SerializerMethodField()
    targetPreview = serializers.SerializerMethodField()
    targetAuthorName = serializers.SerializerMethodField()
    schoolName = serializers.SerializerMethodField()
    resolvedAt = serializers.DateTimeField(source="resolved_at", allow_null=True)
    resolvedByName = serializers.SerializerMethodField()
    resolutionNote = serializers.CharField(source="resolution_note")

    def get_reporterName(self, instance) -> str:
        reporter = instance.reporter
        if reporter is None:
            return "Konto usunięte"
        return f"{reporter.first_name} {reporter.last_name}".strip() or reporter.email

    def _target(self, instance):
        cache = self.context.setdefault("_target_cache", {})
        if instance.pk not in cache:
            cache[instance.pk] = describe_content_report_target(instance)
        return cache[instance.pk]

    def get_targetType(self, instance) -> str:
        return self._target(instance)["targetType"]

    def get_targetTypeLabel(self, instance) -> str:
        return self._target(instance)["targetTypeLabel"]

    def get_targetPreview(self, instance) -> str:
        return self._target(instance)["targetPreview"]

    def get_targetAuthorName(self, instance) -> str:
        return self._target(instance)["targetAuthorName"]

    def get_schoolName(self, instance) -> str:
        return self._target(instance)["schoolName"]

    def get_resolvedByName(self, instance) -> str | None:
        resolver = instance.resolved_by
        if resolver is None:
            return None
        return f"{resolver.first_name} {resolver.last_name}".strip() or resolver.email


class ContentReportResolveSerializer(serializers.Serializer):
    resolutionNote = serializers.CharField(
        source="resolution_note",
        allow_blank=True,
        max_length=2000,
        required=False,
        default="",
    )
    hideContent = serializers.BooleanField(default=False)
