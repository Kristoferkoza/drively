"""Public intake for a school's interest form.

Write-only, so the endpoint cannot be turned into a read oracle for who else applied, and validated server-side for every field the funnel counts on: the form is anonymous, with no account behind it to trust.
"""

import re

from rest_framework import serializers

from apps.users.legal import CURRENT_SCHOOL_LEAD_MARKETING_CONSENT_VERSION

from ..models import (
    SchoolLead,
    SchoolLeadCity,
    SchoolLeadInstructorCount,
    SchoolLeadInterest,
    SchoolLeadSource,
)

_DIGITS = re.compile(r"\d")

# Nine digits is the Polish national number; the pattern stays this loose on
# purpose. A school reachable only on a foreign or non-standard number is a
# lead worth having, and a form that rejects it fails at its one job.
_MINIMUM_PHONE_DIGITS = 9


class SchoolLeadCreateSerializer(serializers.ModelSerializer):
    schoolName = serializers.CharField(source="school_name", max_length=200, trim_whitespace=True)
    city = serializers.ChoiceField(choices=SchoolLeadCity.choices)
    cityOther = serializers.CharField(
        source="city_other",
        max_length=100,
        required=False,
        allow_blank=True,
        trim_whitespace=True,
    )
    contactName = serializers.CharField(source="contact_name", max_length=150, trim_whitespace=True)
    phone = serializers.CharField(max_length=32, trim_whitespace=True)
    email = serializers.EmailField(max_length=254)
    instructorCount = serializers.ChoiceField(
        source="instructor_count", choices=SchoolLeadInstructorCount.choices
    )
    interests = serializers.ListField(
        child=serializers.ChoiceField(choices=SchoolLeadInterest.choices),
        required=False,
        default=list,
        allow_empty=True,
    )
    contactConsent = serializers.BooleanField(source="contact_consent")
    marketingConsent = serializers.BooleanField(
        source="marketing_consent", required=False, default=False
    )
    source = serializers.CharField(required=False, allow_blank=True)  # type: ignore[assignment]

    class Meta:
        model = SchoolLead
        fields = (
            "schoolName",
            "city",
            "cityOther",
            "contactName",
            "phone",
            "email",
            "instructorCount",
            "interests",
            "contactConsent",
            "marketingConsent",
            "source",
        )

    def validate_phone(self, value):
        if len(_DIGITS.findall(value)) < _MINIMUM_PHONE_DIGITS:
            raise serializers.ValidationError(
                "Podaj numer telefonu, na który możemy zadzwonić.", code="phone_required"
            )
        return value

    def validate_contactConsent(self, value):
        # The lawful basis for calling this person. Without it there is no lead,
        # so this is a hard stop rather than a stored `False`.
        if not value:
            raise serializers.ValidationError(
                "Bez zgody na kontakt nie możemy oddzwonić.", code="contact_consent_required"
            )
        return value

    def validate_source(self, value):
        """Unknown attribution degrades to organic instead of being stored."""
        return value if value in SchoolLeadSource.values else SchoolLeadSource.ORGANIC

    def validate(self, attrs):
        if attrs.get("city") == SchoolLeadCity.OTHER and not attrs.get("city_other"):
            raise serializers.ValidationError(
                {"cityOther": "Napisz, w jakim mieście działacie."}, code="city_other_required"
            )

        if attrs.get("city") != SchoolLeadCity.OTHER:
            # A city typed in before switching the select back would otherwise
            # survive as a contradiction of the chosen one.
            attrs["city_other"] = ""

        # Duplicate answers would inflate the "what are they after" counts.
        attrs["interests"] = list(dict.fromkeys(attrs.get("interests") or []))

        # Which checkbox text was agreed to (art. 7(1) GDPR); the
        # row's own created_at is the moment, this form submits once.
        attrs["marketing_consent_version"] = (
            CURRENT_SCHOOL_LEAD_MARKETING_CONSENT_VERSION if attrs.get("marketing_consent") else ""
        )
        return attrs
