import re

from django.utils import timezone
from rest_framework import serializers

from apps.common.date_fields import BoundedDateTimeField

from ...models import CourseDocumentStatus, CourseDocumentType
from ...services.readiness import sync_readiness_from_document

PKK_NUMBER_LENGTH = 20


class CourseDocumentUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=CourseDocumentStatus.values)
    documentNumber = serializers.CharField(required=False, allow_blank=True, max_length=64)
    note = serializers.CharField(required=False, allow_blank=True, max_length=255)
    # The form's read of the document; a save from an older read is refused, not merged.
    expectedUpdatedAt = BoundedDateTimeField(required=False)

    def validate_documentNumber(self, value):
        if self.instance.type != CourseDocumentType.PKK or not value:
            return value
        # A number pasted with spaces is the same number; the profile and the register keep digits only.
        number = "".join(value.split())
        if not re.fullmatch(r"[0-9]+", number):
            raise serializers.ValidationError(
                "Numer PKK składa się wyłącznie z cyfr.", code="pkk_number_not_digits"
            )
        if len(number) != PKK_NUMBER_LENGTH:
            raise serializers.ValidationError(
                f"Numer PKK ma {PKK_NUMBER_LENGTH} cyfr, wpisano {len(number)}.",
                code="pkk_number_length",
            )
        return number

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
