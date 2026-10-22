import re

from rest_framework import serializers

from apps.common.date_fields import BoundedDateTimeField

from ...models import CourseDocumentStatus, CourseDocumentType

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
