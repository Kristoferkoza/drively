from rest_framework import serializers

from apps.driver_zone.choices import (
    DriverZoneLegalImpactLevel,
    DriverZoneLegalUpdateScope,
)


class DriverZoneDraftRevisionSerializer(serializers.Serializer):
    """What a moderator may rewrite in a draft.

    The same fields the editorial agent may file, all optional: a correction is usually a sentence, and the panel would otherwise resend text nobody touched.
    """

    title = serializers.CharField(max_length=180, required=False)
    excerpt = serializers.CharField(max_length=280, required=False)
    content = serializers.CharField(required=False)
    sourceLabel = serializers.CharField(max_length=120, required=False, allow_blank=True)
    sourceUrl = serializers.URLField(required=False, allow_blank=True)
    legalScope = serializers.ChoiceField(
        choices=DriverZoneLegalUpdateScope.choices,
        required=False,
        allow_blank=True,
    )
    legalImpactLevel = serializers.ChoiceField(
        choices=DriverZoneLegalImpactLevel.choices,
        required=False,
        allow_blank=True,
    )
    effectiveFrom = serializers.DateField(required=False, allow_null=True)
    summaryForLearners = serializers.CharField(
        max_length=500,
        required=False,
        allow_blank=True,
    )
    note = serializers.CharField(max_length=500, required=False, allow_blank=True)

    def validate(self, attrs):
        if not {key for key in attrs if key != "note"}:
            raise serializers.ValidationError(
                "Podaj co najmniej jedno pole do poprawienia.", code="revision_fields_required"
            )
        return attrs
