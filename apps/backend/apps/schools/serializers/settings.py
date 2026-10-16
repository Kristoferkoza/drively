from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.common.date_fields import BoundedDateTimeField
from apps.common.postal_code import postal_code_validator
from apps.common.throttling import get_throttle_status

from ..models import DrivingSchool, SchoolStaffMembershipStatus
from ..throttling import build_school_media_throttle_ident


class SchoolSettingsDataSerializer(serializers.ModelSerializer):
    postalCode = serializers.CharField(source="postal_code")
    imageUrl = serializers.URLField(source="image_url", allow_blank=True)
    logoUrl = serializers.URLField(source="logo_url", allow_blank=True)
    openingHours = serializers.CharField(source="opening_hours", allow_blank=True)
    mediaLimits = serializers.SerializerMethodField()
    latitude = serializers.FloatField(allow_null=True)
    longitude = serializers.FloatField(allow_null=True)

    class Meta:
        model = DrivingSchool
        fields = (
            "uuid",
            "name",
            "description",
            "city",
            "street",
            "postalCode",
            "latitude",
            "longitude",
            "phone",
            "email",
            "website",
            "imageUrl",
            "logoUrl",
            "openingHours",
            "mediaLimits",
        )

    @extend_schema_field(serializers.DictField())
    def get_mediaLimits(self, school):
        request = self.context.get("request")
        if not request or not request.user or not request.user.is_authenticated:
            return {
                "coverImage": {
                    "available": True,
                    "retryAfterSeconds": None,
                    "availableAt": None,
                },
                "logo": {
                    "available": True,
                    "retryAfterSeconds": None,
                    "availableAt": None,
                },
            }

        ident = build_school_media_throttle_ident(request.user.pk, school.pk)
        return {
            "coverImage": get_throttle_status("school_cover_upload", ident),
            "logo": get_throttle_status("school_logo_upload", ident),
        }


class SchoolSettingsOrganizationSerializer(serializers.ModelSerializer):
    joinCode = serializers.CharField(source="join_code")
    joinCodeEnabled = serializers.BooleanField(source="join_code_enabled")
    registryNumber = serializers.CharField(source="registry_number")
    registryAuthority = serializers.CharField(source="registry_authority")
    registryVerifiedAt = serializers.DateTimeField(source="registry_verified_at")
    isRegistryVerified = serializers.BooleanField(source="is_registry_verified")
    activeStaffCount = serializers.SerializerMethodField()
    activeVehiclesCount = serializers.SerializerMethodField()
    activeCourseOffersCount = serializers.SerializerMethodField()
    activeStudentsCount = serializers.SerializerMethodField()

    class Meta:
        model = DrivingSchool
        fields = (
            "joinCode",
            "joinCodeEnabled",
            "registryNumber",
            "registryAuthority",
            "isRegistryVerified",
            "registryVerifiedAt",
            "activeStaffCount",
            "activeVehiclesCount",
            "activeCourseOffersCount",
            "activeStudentsCount",
        )

    def get_activeStaffCount(self, school) -> int:
        return school.staff_memberships.filter(
            status=SchoolStaffMembershipStatus.ACTIVE,
        ).count()

    def get_activeVehiclesCount(self, school) -> int:
        return school.vehicles.filter(status="ACTIVE").count()

    def get_activeCourseOffersCount(self, school) -> int:
        return school.course_offers.filter(is_active=True).count()

    def get_activeStudentsCount(self, school) -> int:
        return school.course_enrollments.filter(status="ACTIVE").count()


class SchoolSettingsPreferencesSerializer(serializers.ModelSerializer):
    isActive = serializers.BooleanField(source="is_active")
    cancellationPolicyHours = serializers.IntegerField(source="cancellation_policy_hours")

    class Meta:
        model = DrivingSchool
        fields = ("isActive", "cancellationPolicyHours")


class SchoolSettingsSerializer(serializers.Serializer):
    data = serializers.SerializerMethodField()  # type: ignore[assignment]
    organization = serializers.SerializerMethodField()
    preferences = serializers.SerializerMethodField()
    updatedAt = serializers.DateTimeField(source="updated_at", read_only=True)

    @extend_schema_field(SchoolSettingsDataSerializer)
    def get_data(self, school):
        return SchoolSettingsDataSerializer(
            school,
            context=self.context,
        ).data

    @extend_schema_field(SchoolSettingsOrganizationSerializer)
    def get_organization(self, school):
        return SchoolSettingsOrganizationSerializer(school).data

    @extend_schema_field(SchoolSettingsPreferencesSerializer)
    def get_preferences(self, school):
        return SchoolSettingsPreferencesSerializer(school).data


class SchoolSettingsDataWriteSerializer(serializers.Serializer):
    name = serializers.CharField(required=False, max_length=255, allow_blank=False)
    description = serializers.CharField(required=False, allow_blank=True)
    city = serializers.CharField(required=False, max_length=120, allow_blank=False)
    street = serializers.CharField(required=False, max_length=255, allow_blank=True)
    postalCode = serializers.CharField(
        required=False, max_length=16, allow_blank=True, validators=[postal_code_validator]
    )
    phone = serializers.CharField(required=False, max_length=32, allow_blank=True)
    email = serializers.EmailField(max_length=254, required=False, allow_blank=True)
    website = serializers.URLField(max_length=200, required=False, allow_blank=True)
    openingHours = serializers.CharField(required=False, max_length=255, allow_blank=True)
    latitude = serializers.FloatField(
        required=False,
        allow_null=True,
        min_value=-90,
        max_value=90,
    )
    longitude = serializers.FloatField(
        required=False,
        allow_null=True,
        min_value=-180,
        max_value=180,
    )

    def validate(self, attrs):
        latitude_present = "latitude" in attrs
        longitude_present = "longitude" in attrs
        if latitude_present != longitude_present:
            raise serializers.ValidationError(
                "Szerokość i długość geograficzna muszą być zapisane razem.",
                code="coordinates_incomplete",
            )
        if latitude_present and longitude_present:
            latitude_is_empty = attrs["latitude"] is None
            longitude_is_empty = attrs["longitude"] is None
            if latitude_is_empty != longitude_is_empty:
                raise serializers.ValidationError(
                    "Szerokość i długość geograficzna muszą być zapisane razem.",
                    code="coordinates_incomplete",
                )
        return attrs


class SchoolSettingsOrganizationWriteSerializer(serializers.Serializer):
    # Closing the door does not change the code, so a leaked code stays leaked
    # until it is rotated, the two controls are deliberately independent.
    joinCodeEnabled = serializers.BooleanField(required=False)
    registryNumber = serializers.CharField(
        required=False,
        max_length=120,
        allow_blank=True,
    )
    registryAuthority = serializers.CharField(
        required=False,
        max_length=255,
        allow_blank=True,
    )


class SchoolSettingsPreferencesWriteSerializer(serializers.Serializer):
    isActive = serializers.BooleanField(required=False)
    cancellationPolicyHours = serializers.IntegerField(
        required=False,
        min_value=0,
        max_value=168,
    )


class SchoolSettingsUpdateSerializer(serializers.Serializer):
    data = SchoolSettingsDataWriteSerializer(required=False)  # type: ignore[assignment]
    organization = SchoolSettingsOrganizationWriteSerializer(required=False)
    preferences = SchoolSettingsPreferencesWriteSerializer(required=False)
    # One token for the school row: a save from a page read before any other write is refused.
    expectedUpdatedAt = BoundedDateTimeField(required=False)

    def validate(self, attrs):
        if not attrs.keys() & {"data", "organization", "preferences"}:
            raise serializers.ValidationError(
                "Brakuje danych ustawień szkoły do zapisu.", code="settings_missing"
            )
        return attrs

    def update(self, instance, validated_data):
        data = validated_data.get("data", {})
        organization = validated_data.get("organization", {})
        preferences = validated_data.get("preferences", {})

        field_map = {
            "name": "name",
            "description": "description",
            "city": "city",
            "street": "street",
            "postalCode": "postal_code",
            "phone": "phone",
            "email": "email",
            "website": "website",
            "openingHours": "opening_hours",
            "latitude": "latitude",
            "longitude": "longitude",
            "joinCodeEnabled": "join_code_enabled",
            "registryNumber": "registry_number",
            "registryAuthority": "registry_authority",
            "isActive": "is_active",
            "cancellationPolicyHours": "cancellation_policy_hours",
        }
        values = {**data, **organization, **preferences}
        update_fields = []

        for input_key, model_field in field_map.items():
            if input_key not in values:
                continue
            setattr(instance, model_field, values[input_key])
            update_fields.append(model_field)

        if update_fields:
            instance.save(update_fields=(*update_fields, "updated_at"))

        return instance

    def create(self, validated_data):
        raise NotImplementedError("School settings can only update an existing school.")


class SchoolJoinCodeSerializer(serializers.Serializer):
    """The one field the rotate endpoint answers with."""

    joinCode = serializers.CharField()


class SchoolMediaUploadRequestSerializer(serializers.Serializer):
    """One image field, named the way the view reads it from request.FILES."""

    image = serializers.ImageField()
