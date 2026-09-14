from rest_framework import serializers

from apps.driver_zone.choices import (
    DriverZoneSubmissionModerationAction,
    DriverZoneSubmissionRejectionReason,
)


class DriverZoneSubmissionModerationSerializer(serializers.Serializer):
    action = serializers.ChoiceField(
        choices=DriverZoneSubmissionModerationAction.choices,
    )
    rejectionReason = serializers.ChoiceField(
        source="rejection_reason",
        choices=DriverZoneSubmissionRejectionReason.choices,
        allow_blank=True,
        required=False,
    )
    note = serializers.CharField(
        max_length=500,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )

    def validate(self, attrs):
        action = attrs.get("action")
        rejection_reason = attrs.get("rejection_reason", "")
        note = attrs.get("note", "")

        if action == DriverZoneSubmissionModerationAction.REJECT and not rejection_reason:
            raise serializers.ValidationError(
                {"rejectionReason": ["Wybierz powód odrzucenia zgłoszenia."]},
                code="rejection_reason_required",
            )

        if action == DriverZoneSubmissionModerationAction.REQUEST_CHANGES and not note:
            raise serializers.ValidationError(
                {"note": ["Napisz, co autor powinien poprawić przed ponowną publikacją."]},
                code="note_required",
            )

        if action in (
            DriverZoneSubmissionModerationAction.PUBLISH,
            DriverZoneSubmissionModerationAction.REQUEST_CHANGES,
        ):
            attrs["rejection_reason"] = ""

        return attrs


class DriverZoneSubmissionModerationResponseSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    status = serializers.CharField()
    statusLabel = serializers.CharField()
    rejectionReason = serializers.CharField(allow_blank=True)
    rejectionReasonLabel = serializers.CharField(allow_blank=True)
