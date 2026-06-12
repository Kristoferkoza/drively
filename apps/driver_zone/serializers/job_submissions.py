from django.utils import timezone
from rest_framework import serializers

from apps.driver_zone.choices import (
    DriverZoneJobContractType,
    DriverZoneJobExperienceLevel,
    DriverZoneJobOfferType,
    DriverZoneJobWorkMode,
)
from apps.driver_zone.validators import validate_driver_zone_submission_policy

from .submission_tags import DriverZoneSubmissionTagMixin


class DriverZoneJobOfferSubmissionSerializer(
    DriverZoneSubmissionTagMixin,
    serializers.Serializer,
):
    title = serializers.CharField(max_length=180, trim_whitespace=True)
    excerpt = serializers.CharField(max_length=280, trim_whitespace=True)
    content = serializers.CharField(trim_whitespace=True)
    organizationName = serializers.CharField(
        source="organization_name",
        max_length=150,
        min_length=2,
        trim_whitespace=True,
        error_messages={
            "min_length": "Podaj nazwę firmy publikującej ofertę.",
        },
    )
    externalUrl = serializers.URLField(
        source="external_url",
        allow_blank=True,
        required=False,
    )
    employerDescription = serializers.CharField(
        source="employer_description",
        max_length=500,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    employerWebsiteUrl = serializers.URLField(
        source="employer_website_url",
        allow_blank=True,
        required=False,
    )
    contactEmail = serializers.EmailField(
        source="contact_email",
        allow_blank=True,
        required=False,
    )
    contactPhone = serializers.CharField(
        source="contact_phone",
        max_length=40,
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    city = serializers.CharField(
        max_length=120,
        min_length=2,
        trim_whitespace=True,
        error_messages={"min_length": "Podaj lokalizację oferty."},
    )
    licenseCategory = serializers.CharField(
        source="license_category",
        max_length=10,
        min_length=1,
        trim_whitespace=True,
        error_messages={
            "blank": "Podaj wymaganą kategorię prawa jazdy.",
            "min_length": "Podaj wymaganą kategorię prawa jazdy.",
        },
    )
    jobOfferType = serializers.ChoiceField(
        source="job_offer_type",
        choices=DriverZoneJobOfferType.choices,
    )
    jobContractType = serializers.ChoiceField(
        source="job_contract_type",
        choices=DriverZoneJobContractType.choices,
    )
    jobRequirements = serializers.CharField(
        source="job_requirements",
        min_length=20,
        trim_whitespace=True,
        error_messages={"min_length": "Wymagania muszą mieć co najmniej 20 znaków."},
    )
    jobResponsibilities = serializers.CharField(
        source="job_responsibilities",
        min_length=20,
        trim_whitespace=True,
        error_messages={"min_length": "Obowiązki muszą mieć co najmniej 20 znaków."},
    )
    jobWorkMode = serializers.ChoiceField(
        source="job_work_mode",
        choices=DriverZoneJobWorkMode.choices,
    )
    jobWorkSystem = serializers.CharField(
        source="job_work_system",
        max_length=120,
        min_length=2,
        trim_whitespace=True,
        error_messages={"min_length": "Podaj system albo harmonogram pracy."},
    )
    jobSalary = serializers.CharField(
        source="job_salary",
        max_length=120,
        min_length=2,
        trim_whitespace=True,
        error_messages={
            "min_length": "Podaj wynagrodzenie albo wpisz, że nie podano.",
        },
    )
    jobSalaryMin = serializers.IntegerField(
        source="job_salary_min",
        min_value=0,
        allow_null=True,
        required=False,
    )
    jobSalaryMax = serializers.IntegerField(
        source="job_salary_max",
        min_value=0,
        allow_null=True,
        required=False,
    )
    jobBenefits = serializers.CharField(
        source="job_benefits",
        allow_blank=True,
        required=False,
        trim_whitespace=True,
    )
    jobApplicationDeadline = serializers.DateField(
        source="job_application_deadline",
        allow_null=True,
        required=False,
    )
    isRemoteRecruitment = serializers.BooleanField(
        source="is_remote_recruitment",
        required=False,
    )
    jobExperienceLevel = serializers.ChoiceField(
        source="job_experience_level",
        choices=DriverZoneJobExperienceLevel.choices,
    )
    tags = serializers.ListField(
        child=serializers.SlugField(max_length=80),
        allow_empty=True,
        required=False,
    )

    def validate_title(self, value):
        if len(value) < 5:
            raise serializers.ValidationError("Tytuł musi mieć co najmniej 5 znaków.")
        return value

    def validate_excerpt(self, value):
        if len(value) < 20:
            raise serializers.ValidationError(
                "Krótki opis musi mieć co najmniej 20 znaków."
            )
        return value

    def validate_content(self, value):
        if len(value) < 80:
            raise serializers.ValidationError(
                "Opis oferty musi mieć co najmniej 80 znaków."
            )
        return value

    def validate(self, attrs):
        if not (
            attrs.get("external_url")
            or attrs.get("contact_email")
            or attrs.get("contact_phone")
        ):
            raise serializers.ValidationError(
                {
                    "nonFieldErrors": [
                        "Podaj przynajmniej jedną metodę kontaktu do rekrutacji."
                    ]
                }
            )

        salary_min = attrs.get("job_salary_min")
        salary_max = attrs.get("job_salary_max")
        if (salary_min is None) != (salary_max is None):
            raise serializers.ValidationError(
                {
                    "jobSalaryMax": [
                        "Podaj obie granice wynagrodzenia albo zostaw obie puste."
                    ]
                }
            )

        if (
            salary_min is not None
            and salary_max is not None
            and salary_min > salary_max
        ):
            raise serializers.ValidationError(
                {
                    "jobSalaryMax": [
                        "Górna granica wynagrodzenia nie może być niższa od dolnej."
                    ]
                }
            )

        application_deadline = attrs.get("job_application_deadline")
        if application_deadline and application_deadline < timezone.localdate():
            raise serializers.ValidationError(
                {
                    "jobApplicationDeadline": [
                        "Termin aplikowania nie może być z przeszłości."
                    ]
                }
            )

        validate_driver_zone_submission_policy(
            text_fields=[
                ("title", "Tytuł", attrs.get("title", "")),
                ("excerpt", "Krótki opis", attrs.get("excerpt", "")),
                ("content", "Opis oferty", attrs.get("content", "")),
                (
                    "employerDescription",
                    "Krótki opis pracodawcy",
                    attrs.get("employer_description", ""),
                ),
                ("jobRequirements", "Wymagania", attrs.get("job_requirements", "")),
                (
                    "jobResponsibilities",
                    "Obowiązki",
                    attrs.get("job_responsibilities", ""),
                ),
                ("jobBenefits", "Benefity i wsparcie", attrs.get("job_benefits", "")),
            ],
            url_fields=[
                (
                    "employerWebsiteUrl",
                    "Strona firmy",
                    attrs.get("employer_website_url", ""),
                ),
                ("externalUrl", "Link do aplikowania", attrs.get("external_url", "")),
            ],
        )

        return attrs
