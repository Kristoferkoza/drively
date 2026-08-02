from rest_framework import serializers

from apps.driver_zone.choices import (
    DriverZoneLegalImpactLevel,
    DriverZoneLegalUpdateScope,
)


class DriverZoneEditorialDraftSerializer(serializers.Serializer):
    """What the editorial agent may say about a legal change (L26-DZ-06).

    Deliberately narrow, and in one direction: everything here describes the
    change itself. There is no `status` and no `publishedAt`, because the one
    thing the caller must never be able to say is that this is ready to read.
    """

    title = serializers.CharField(max_length=180)
    excerpt = serializers.CharField(max_length=280)
    content = serializers.CharField()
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


class DriverZoneEditorialDraftResponseSerializer(serializers.Serializer):
    """What the agent gets back: where the draft went, and that it is not live."""

    uuid = serializers.UUIDField()
    status = serializers.CharField()
    statusLabel = serializers.CharField()
