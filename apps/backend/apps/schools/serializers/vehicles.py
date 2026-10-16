from rest_framework import serializers

from apps.common.date_fields import BoundedDateField, BoundedDateTimeField
from apps.licensing.models import LicenseCategory

from ..models import SchoolVehicle, SchoolVehicleStatus, VehicleTransmission
from ..presenters.vehicles import normalize_registration_number


class SchoolVehicleSerializer(serializers.ModelSerializer):
    registrationNumber = serializers.CharField(
        source="registration_number",
        allow_blank=True,
    )
    licenseCategory = serializers.CharField(source="license_category.code")
    licenseCategoryName = serializers.CharField(source="license_category.name")
    inspectionValidUntil = serializers.DateField(
        source="inspection_valid_until",
        allow_null=True,
    )
    insuranceValidUntil = serializers.DateField(
        source="insurance_valid_until",
        allow_null=True,
    )
    autocascoValidUntil = serializers.DateField(
        source="autocasco_valid_until",
        allow_null=True,
    )
    serviceNotes = serializers.CharField(source="service_notes", allow_blank=True)
    isActive = serializers.BooleanField(source="is_active")
    updatedAt = serializers.DateTimeField(source="updated_at")
    scheduledLessonsCount = serializers.SerializerMethodField()
    completedLessonsCount = serializers.SerializerMethodField()

    class Meta:
        model = SchoolVehicle
        fields = (
            "uuid",
            "brand",
            "model",
            "year",
            "registrationNumber",
            "licenseCategory",
            "licenseCategoryName",
            "transmission",
            "status",
            "inspectionValidUntil",
            "insuranceValidUntil",
            "autocascoValidUntil",
            "serviceNotes",
            "isActive",
            "updatedAt",
            "scheduledLessonsCount",
            "completedLessonsCount",
        )

    def get_scheduledLessonsCount(self, vehicle) -> int:
        return getattr(vehicle, "scheduled_lessons_count", 0)

    def get_completedLessonsCount(self, vehicle) -> int:
        return getattr(vehicle, "completed_lessons_count", 0)


class SchoolVehicleSummarySerializer(serializers.Serializer):
    totalCount = serializers.IntegerField()
    activeCount = serializers.IntegerField()
    inServiceCount = serializers.IntegerField()
    retiredCount = serializers.IntegerField()


class SchoolVehicleWriteSerializer(serializers.Serializer):
    brand = serializers.CharField(max_length=120, trim_whitespace=True)
    model = serializers.CharField(max_length=120, trim_whitespace=True)
    year = serializers.IntegerField(min_value=1950, max_value=2100)
    registrationNumber = serializers.CharField(
        max_length=32,
        trim_whitespace=True,
        error_messages={
            "required": "Podaj numer rejestracyjny.",
            "blank": "Podaj numer rejestracyjny.",
        },
    )
    licenseCategory = serializers.CharField(max_length=16, trim_whitespace=True)
    # Which branch the vehicle is filed in, read by the create view only: the
    # edit shares this serializer and leaves the branch where it was.
    branchUuid = serializers.UUIDField(required=False, allow_null=True)
    transmission = serializers.ChoiceField(
        choices=VehicleTransmission.values,
        default=VehicleTransmission.MANUAL,
        required=False,
    )
    status = serializers.ChoiceField(
        choices=SchoolVehicleStatus.values,
        default=SchoolVehicleStatus.ACTIVE,
        required=False,
    )
    inspectionValidUntil = BoundedDateField(required=False, allow_null=True)
    insuranceValidUntil = BoundedDateField(required=False, allow_null=True)
    autocascoValidUntil = BoundedDateField(required=False, allow_null=True)
    serviceNotes = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=2000,
        trim_whitespace=True,
    )
    expectedUpdatedAt = BoundedDateTimeField(required=False)

    default_error_messages = {
        "invalid_category": "Wybrana kategoria prawa jazdy nie istnieje.",
        "duplicate_registration": (
            "Pojazd z tym numerem rejestracyjnym już istnieje w tej szkole."
        ),
    }

    def validate_brand(self, value):
        if len(value.strip()) < 2:
            raise serializers.ValidationError(
                "Marka musi mieć co najmniej 2 znaki.", code="brand_too_short"
            )
        return value.strip()

    def validate_model(self, value):
        if len(value.strip()) < 1:
            raise serializers.ValidationError("Model jest wymagany.", code="model_required")
        return value.strip()

    def validate_licenseCategory(self, value):
        return value.strip().upper()

    def validate_registrationNumber(self, value):
        return normalize_registration_number(value)

    def validate(self, attrs):
        school = self.context["school"]
        instance = self.context.get("instance")

        category_code = attrs.get("licenseCategory")
        if category_code:
            try:
                attrs["license_category"] = LicenseCategory.objects.get(
                    code=category_code,
                    is_active=True,
                )
            except LicenseCategory.DoesNotExist as exc:
                raise serializers.ValidationError(
                    {"licenseCategory": self.error_messages["invalid_category"]},
                    code="invalid_category",
                ) from exc

        registration_number = attrs.get("registrationNumber")
        if registration_number:
            existing = SchoolVehicle.objects.filter(
                school=school,
                registration_number=registration_number,
            )
            if instance is not None:
                existing = existing.exclude(pk=instance.pk)
            if existing.exists():
                raise serializers.ValidationError(
                    {"registrationNumber": self.error_messages["duplicate_registration"]},
                    code="duplicate_registration",
                )

        return attrs

    def save(self, *, school, branch=None, instance=None):
        data = dict(self.validated_data)
        license_category = data.pop("license_category")
        data.pop("licenseCategory", None)
        registration_number = data.pop("registrationNumber", "")
        inspection_valid_until = data.pop("inspectionValidUntil", None)
        insurance_valid_until = data.pop("insuranceValidUntil", None)
        autocasco_valid_until = data.pop("autocascoValidUntil", None)
        service_notes = data.pop("serviceNotes", "")
        # Read by the view before this call, never written on the model: the
        # branch arrives as the `branch` argument once resolved.
        data.pop("branchUuid", None)
        data.pop("expectedUpdatedAt", None)
        status = data.get("status", SchoolVehicleStatus.ACTIVE)

        payload = {
            **data,
            "school": school,
            "license_category": license_category,
            "registration_number": registration_number,
            "inspection_valid_until": inspection_valid_until,
            "insurance_valid_until": insurance_valid_until,
            "autocasco_valid_until": autocasco_valid_until,
            "service_notes": service_notes,
            "is_active": status == SchoolVehicleStatus.ACTIVE,
        }

        if instance is None:
            return SchoolVehicle.objects.create(**payload, branch=branch)

        for field, value in payload.items():
            if field == "school":
                continue
            setattr(instance, field, value)
        instance.save()
        return instance
