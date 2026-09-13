from rest_framework import serializers

from ..models import CandidateProfile


class CandidateProfileSerializer(serializers.ModelSerializer):
    pkkNumber = serializers.CharField(source="pkk_number", read_only=True)
    issuedAt = serializers.DateField(source="issued_at", read_only=True)
    # A method field, not a dotted source: the school is null whenever the
    # profile is free, and a dotted source walks into that null.
    blockedBySchool = serializers.SerializerMethodField()

    def get_blockedBySchool(self, profile) -> str | None:
        return profile.blocked_by_school.name if profile.blocked_by_school else None

    class Meta:
        model = CandidateProfile
        fields = ("uuid", "category", "pkkNumber", "status", "issuedAt", "blockedBySchool")
        read_only_fields = fields


class CandidateProfileWriteSerializer(serializers.Serializer):
    """What the candidate may say about their own profile.

    The number and the issue date only, because whether a school holds the profile is answered by the school taking it.
    """

    pkkNumber = serializers.CharField(max_length=32)
    issuedAt = serializers.DateField(required=False, allow_null=True)
