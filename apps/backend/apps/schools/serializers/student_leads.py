"""Learner inquiry to one school: intake and panel views.

The intake accepts four things and refuses everything else, so a client that starts sending a surname gets a 400 rather than a column nobody asked for.
"""

import re

from rest_framework import serializers

from apps.users.names import name_validator

_DIGITS = re.compile(r"\d")

# Same loose rule as the B2B form: nine digits is the Polish national number,
# and a form that rejects anything else fails at its one job.
_MINIMUM_PHONE_DIGITS = 9


class StudentLeadCreateSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=100, trim_whitespace=True, validators=[name_validator])
    # Not required when the learner is queueing for a named offer: the category
    # is that offer's, and asking twice would let the two disagree.
    category = serializers.CharField(
        max_length=8, required=False, allow_blank=True, trim_whitespace=True
    )
    courseOfferUuid = serializers.UUIDField(required=False, allow_null=True)
    phone = serializers.CharField(
        max_length=32, required=False, allow_blank=True, trim_whitespace=True
    )
    email = serializers.EmailField(max_length=254, required=False, allow_blank=True)
    message = serializers.CharField(
        max_length=1000, required=False, allow_blank=True, trim_whitespace=True
    )

    def validate_phone(self, value):
        if value and len(_DIGITS.findall(value)) < _MINIMUM_PHONE_DIGITS:
            raise serializers.ValidationError(
                "Podaj numer, na który szkoła może oddzwonić.", code="phone_required"
            )
        return value

    def validate(self, attrs):
        # One channel is enough, none is not. The learner chooses which; the
        # school gets exactly one way to answer and nothing beyond it.
        if not attrs.get("phone") and not attrs.get("email"):
            raise serializers.ValidationError(
                {"phone": "Zostaw telefon albo e-mail, inaczej szkoła nie odpowie."},
                code="contact_required",
            )
        if not attrs.get("category") and not attrs.get("courseOfferUuid"):
            raise serializers.ValidationError(
                {"category": "Wybierz kategorię prawa jazdy."}, code="category_required"
            )
        return attrs


class StudentLeadSerializer(serializers.Serializer):
    """One inquiry as the front desk reads it."""

    uuid = serializers.UUIDField()
    name = serializers.CharField()
    phone = serializers.CharField(allow_blank=True)
    email = serializers.CharField(allow_blank=True)
    category = serializers.CharField()
    message = serializers.CharField(allow_blank=True)
    status = serializers.CharField()
    statusLabel = serializers.CharField()
    createdAt = serializers.DateTimeField()
    handledAt = serializers.DateTimeField(allow_null=True)
    handledByName = serializers.CharField(allow_blank=True)
    # which offer the person is queueing for, empty for a plain
    # question. The panel needs the difference to be visible, not inferred.
    offerName = serializers.CharField(allow_blank=True)
    isWaitingForSeat = serializers.BooleanField()


class StudentLeadListSerializer(serializers.Serializer):
    leads = StudentLeadSerializer(many=True)
    newCount = serializers.IntegerField()
    waitingCount = serializers.IntegerField()


class StudentLeadUpdateSerializer(serializers.Serializer):
    status = serializers.CharField(max_length=16)
