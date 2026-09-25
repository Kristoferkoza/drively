from rest_framework import serializers

from .post_mixins import DriverZoneLegalChangeFieldsMixin


class DriverZoneDraftRevisionSerializer(DriverZoneLegalChangeFieldsMixin):
    """What a moderator may rewrite in a draft.

    The same fields the editorial agent may file, all optional: a correction is usually a sentence, and the panel would otherwise resend text nobody touched.
    """

    title = serializers.CharField(max_length=180, required=False)
    excerpt = serializers.CharField(max_length=280, required=False)
    content = serializers.CharField(required=False)
    note = serializers.CharField(max_length=500, required=False, allow_blank=True)

    def validate(self, attrs):
        if not {key for key in attrs if key != "note"}:
            raise serializers.ValidationError(
                "Podaj co najmniej jedno pole do poprawienia.", code="revision_fields_required"
            )
        return attrs
