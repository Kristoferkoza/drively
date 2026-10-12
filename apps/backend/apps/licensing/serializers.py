from django.utils import timezone
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.common.date_fields import BoundedDateField

from .models import LicenseCategory
from .services import ExistingLicenseInfo, build_eligibility, get_minimum_course_hours


class LicenseCategorySerializer(serializers.ModelSerializer):
    iconKey = serializers.CharField(source="icon_key")
    minAgeYears = serializers.IntegerField(source="min_age_years")
    minimumAgeNote = serializers.CharField(source="minimum_age_note", allow_blank=True)
    courseStartOffsetMonths = serializers.IntegerField(source="course_start_offset_months")
    allowsUnderageLicense = serializers.BooleanField(source="allows_underage_license")
    underageRestrictionNote = serializers.CharField(
        source="underage_restriction_note", allow_blank=True
    )
    requiresGuardianConsentUnder18 = serializers.BooleanField(
        source="requires_guardian_consent_under_18"
    )
    requiresMedicalCertificate = serializers.BooleanField(source="requires_medical_certificate")
    requiresPsychologicalCertificate = serializers.BooleanField(
        source="requires_psychological_certificate"
    )
    requiresExistingLicenseCategory = serializers.CharField(
        source="requires_existing_license_category", allow_blank=True
    )
    existingLicenseMinYears = serializers.IntegerField(
        source="existing_license_min_years", allow_null=True
    )
    isProfessional = serializers.BooleanField(source="is_professional")
    professionalQualificationNote = serializers.CharField(
        source="professional_qualification_note", allow_blank=True
    )
    legalNote = serializers.CharField(source="legal_note", allow_blank=True)
    eligibility = serializers.SerializerMethodField()
    minimumTheoryHours = serializers.SerializerMethodField()
    minimumPracticeHours = serializers.SerializerMethodField()

    class Meta:
        model = LicenseCategory
        fields = (
            "uuid",
            "code",
            "name",
            "description",
            "iconKey",
            "display_order",
            "minAgeYears",
            "minimumAgeNote",
            "courseStartOffsetMonths",
            "allowsUnderageLicense",
            "underageRestrictionNote",
            "requiresGuardianConsentUnder18",
            "requiresMedicalCertificate",
            "requiresPsychologicalCertificate",
            "requiresExistingLicenseCategory",
            "existingLicenseMinYears",
            "isProfessional",
            "professionalQualificationNote",
            "legalNote",
            "eligibility",
            "minimumTheoryHours",
            "minimumPracticeHours",
        )

    def get_minimumTheoryHours(self, category) -> int:
        return get_minimum_course_hours(category.code)[0]

    def get_minimumPracticeHours(self, category) -> int:
        return get_minimum_course_hours(category.code)[1]

    @extend_schema_field(serializers.DictField())
    def get_eligibility(self, category):
        request = self.context.get("request")
        birth_date = self.context.get("birth_date")
        if birth_date is None and request and request.user.is_authenticated:
            birth_date = request.user.birth_date

        existing_license = self.context.get("existing_license")
        return build_eligibility(
            category,
            birth_date,
            today=timezone.localdate(),
            existing_license=existing_license,
        )


class LicenseEligibilityQuerySerializer(serializers.Serializer):
    birthDate = BoundedDateField(required=False)
    existingCategory = serializers.CharField(required=False, allow_blank=True)
    existingIssuedAt = BoundedDateField(required=False)

    def get_existing_license(self) -> ExistingLicenseInfo | None:
        category = self.validated_data.get("existingCategory")
        issued_at = self.validated_data.get("existingIssuedAt")
        if not category and not issued_at:
            return None
        return ExistingLicenseInfo(category=category, issued_at=issued_at)


class LicenseEligibilitySerializer(serializers.Serializer):
    """Whether this person may start this category, and what it will take.
    Declared so the dictionary `build_eligibility` returns can be compared with the Zod schema.
    """

    status = serializers.CharField()
    minAgeYears = serializers.IntegerField()
    eligibleFrom = serializers.DateField(allow_null=True)
    licenseAgeDate = serializers.DateField(allow_null=True)
    canStartCourse = serializers.BooleanField()
    canObtainLicense = serializers.BooleanField()
    requiresGuardianConsent = serializers.BooleanField()
    requiresMedicalCertificate = serializers.BooleanField()
    requiresPsychologicalCertificate = serializers.BooleanField()
    requiresExistingLicenseCategory = serializers.CharField(allow_null=True)
    requiredDocuments = serializers.ListField(child=serializers.CharField())
    legalNotes = serializers.ListField(child=serializers.CharField())
