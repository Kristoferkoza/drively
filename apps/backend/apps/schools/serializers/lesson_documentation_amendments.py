from decimal import Decimal

from rest_framework import serializers

from ..models import (
    DrivingLessonStatus,
    LessonEntryAmendment,
)
from ..presenters.users import get_user_display_name


class LessonEntryAmendmentSerializer(serializers.ModelSerializer):
    status = serializers.SerializerMethodField()
    statusLabel = serializers.CharField(source="get_status_display")
    fieldName = serializers.CharField(source="field_name")
    fieldLabel = serializers.CharField(source="field_label")
    oldValueHash = serializers.CharField(source="old_value_hash")
    newValue = serializers.CharField(source="new_value")
    requestedByName = serializers.SerializerMethodField()
    resolvedByName = serializers.SerializerMethodField()
    resolutionNote = serializers.CharField(source="resolution_note", allow_blank=True)
    resolvedAt = serializers.DateTimeField(source="resolved_at", allow_null=True)
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    class Meta:
        model = LessonEntryAmendment
        fields = (
            "uuid",
            "status",
            "statusLabel",
            "fieldName",
            "fieldLabel",
            "oldValueHash",
            "newValue",
            "reason",
            "resolutionNote",
            "requestedByName",
            "resolvedByName",
            "resolvedAt",
            "createdAt",
            "updatedAt",
        )

    def get_status(self, amendment) -> str:
        return amendment.status.lower()

    def get_requestedByName(self, amendment) -> str:
        if amendment.requested_by_id:
            return get_user_display_name(amendment.requested_by)
        return ""

    def get_resolvedByName(self, amendment) -> str:
        if amendment.resolved_by_id:
            return get_user_display_name(amendment.resolved_by)
        return ""


class LessonStatusAmendmentOptionSerializer(serializers.Serializer):
    status = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]


class LessonEntryAmendmentListSerializer(serializers.Serializer):
    items = LessonEntryAmendmentSerializer(many=True)
    totalCount = serializers.IntegerField()
    # Which fields may be corrected at all, sent with the list so the form does
    # not keep a second copy: a field offered there and refused on POST is a
    # form that fails after it is filled.
    fields = serializers.DictField(child=serializers.CharField())  # type: ignore[assignment]
    # Valid targets for the `status` correction, as a list rather than a dict
    # keyed by status: the client camelCases keys recursively, which would stop
    # them matching `DrivingLessonStatus`. Empty when there is no target.
    statusOptions = LessonStatusAmendmentOptionSerializer(many=True)


class LessonEntryAmendmentCreateSerializer(serializers.Serializer):
    fieldName = serializers.CharField(max_length=64)
    newValue = serializers.CharField(allow_blank=False, trim_whitespace=True, max_length=2000)
    reason = serializers.CharField(allow_blank=False, trim_whitespace=True, max_length=2000)

    def validate_fieldName(self, value):
        allowed_fields = self.context.get("allowed_fields") or {}
        if value not in allowed_fields:
            raise serializers.ValidationError(
                "Nieobsługiwane pole korekty.", code="unsupported_amendment_field"
            )
        return value

    def _get_value_validator(self, field_name):
        validators = {
            "lessonDate": serializers.DateField(),
            "startedAt": serializers.DateTimeField(),
            "endedAt": serializers.DateTimeField(),
            "durationMinutes": serializers.IntegerField(min_value=1, max_value=600),
            "practiceUnits": serializers.DecimalField(
                max_digits=5,
                decimal_places=2,
                min_value=Decimal("0.25"),
                max_value=Decimal("10.00"),
            ),
            "kilometers": serializers.DecimalField(
                max_digits=7,
                decimal_places=1,
                min_value=Decimal("0.0"),
                max_value=Decimal("1000.0"),
            ),
            "officialTopic": serializers.CharField(allow_blank=True, max_length=255),
            "vehicleRegistrationSnapshot": serializers.CharField(max_length=32),
            "instructorRecordNumberSnapshot": serializers.CharField(max_length=64),
            # Broader than one lesson's actual targets: which are offered from
            # its current status is a per-request question for the service.
            "status": serializers.ChoiceField(
                choices=[
                    DrivingLessonStatus.COMPLETED,
                    DrivingLessonStatus.CANCELLED,
                    DrivingLessonStatus.NO_SHOW,
                ]
            ),
        }
        return validators[field_name]

    def validate(self, attrs):
        new_value = attrs.get("newValue", "").strip()
        reason = attrs.get("reason", "").strip()
        if not new_value:
            raise serializers.ValidationError(
                {"newValue": "Nowa wartość jest wymagana."}, code="new_value_required"
            )
        if not reason:
            raise serializers.ValidationError(
                {"reason": "Powód korekty jest wymagany."}, code="reason_required"
            )
        validator = self._get_value_validator(attrs["fieldName"])
        try:
            validator.run_validation(new_value)
        except serializers.ValidationError as exc:
            raise serializers.ValidationError(
                {"newValue": exc.detail}, code="invalid_new_value"
            ) from exc
        attrs["newValue"] = new_value
        attrs["reason"] = reason
        return attrs


class LessonEntryAmendmentResolutionSerializer(serializers.Serializer):
    resolutionNote = serializers.CharField(
        required=False,
        allow_blank=True,
        trim_whitespace=True,
        max_length=2000,
    )
