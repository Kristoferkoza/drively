from django.utils import timezone
from rest_framework import serializers

from ...models import CourseDocumentStatus
from ...services.readiness import sync_readiness_from_document


class CourseDocumentUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=CourseDocumentStatus.values)
    documentNumber = serializers.CharField(required=False, allow_blank=True, max_length=64)
    note = serializers.CharField(required=False, allow_blank=True, max_length=255)

    def update(self, instance, validated_data):
        new_status = validated_data.get("status", instance.status)
        instance.status = new_status
        if "documentNumber" in validated_data:
            instance.document_number = validated_data["documentNumber"].strip()
        if "note" in validated_data:
            instance.note = validated_data["note"].strip()

        reviewer = self.context["request"].user
        if new_status in (
            CourseDocumentStatus.ACCEPTED,
            CourseDocumentStatus.NEEDS_CORRECTION,
            CourseDocumentStatus.REJECTED,
        ):
            instance.verified_by = reviewer
            instance.verified_at = timezone.now()
        else:
            instance.verified_by = None
            instance.verified_at = None

        instance.save(
            update_fields=[
                "status",
                "document_number",
                "note",
                "verified_by",
                "verified_at",
                "updated_at",
            ]
        )
        sync_readiness_from_document(instance, updated_by=reviewer)
        return instance
