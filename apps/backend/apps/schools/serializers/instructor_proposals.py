"""Serializers for instructor assignment proposal workflows."""

from django.utils import timezone
from rest_framework import serializers

from ..models import InstructorAssignmentProposal, InstructorAssignmentProposalStatus
from ..presenters.users import get_membership_display_name, get_user_display_name


class InstructorAssignmentProposalSerializer(serializers.ModelSerializer):
    proposedInstructorUuid = serializers.UUIDField(source="proposed_instructor.user.uuid")
    proposedInstructorName = serializers.SerializerMethodField()
    previousPreferredInstructorUuid = serializers.UUIDField(
        source="previous_preferred_instructor.user.uuid",
        allow_null=True,
    )
    previousPreferredInstructorName = serializers.SerializerMethodField()
    previousAssignedInstructorUuid = serializers.UUIDField(
        source="previous_assigned_instructor.user.uuid",
        allow_null=True,
    )
    previousAssignedInstructorName = serializers.SerializerMethodField()
    reasonLabel = serializers.CharField(source="get_reason_display")
    createdByName = serializers.SerializerMethodField()
    responseNote = serializers.CharField(source="response_note", allow_blank=True)
    expiresAt = serializers.DateTimeField(source="expires_at")
    respondedAt = serializers.DateTimeField(source="responded_at", allow_null=True)
    createdAt = serializers.DateTimeField(source="created_at")
    isActive = serializers.SerializerMethodField()

    class Meta:
        model = InstructorAssignmentProposal
        fields = (
            "uuid",
            "status",
            "reason",
            "reasonLabel",
            "proposedInstructorUuid",
            "proposedInstructorName",
            "previousPreferredInstructorUuid",
            "previousPreferredInstructorName",
            "previousAssignedInstructorUuid",
            "previousAssignedInstructorName",
            "message",
            "responseNote",
            "expiresAt",
            "respondedAt",
            "createdByName",
            "createdAt",
            "isActive",
        )

    def get_isActive(self, proposal) -> bool:
        return (
            proposal.status == InstructorAssignmentProposalStatus.PENDING
            and proposal.expires_at > timezone.now()
        )

    def get_proposedInstructorName(self, proposal) -> str:
        return get_membership_display_name(proposal.proposed_instructor)

    def get_previousPreferredInstructorName(self, proposal) -> str:
        return get_membership_display_name(proposal.previous_preferred_instructor)

    def get_previousAssignedInstructorName(self, proposal) -> str:
        return get_membership_display_name(proposal.previous_assigned_instructor)

    def get_createdByName(self, proposal) -> str:
        if proposal.created_by is None:
            return ""
        return get_user_display_name(proposal.created_by)


class InstructorAssignmentProposalResponseSerializer(serializers.Serializer):
    accepted = serializers.BooleanField()
    responseNote = serializers.CharField(required=False, allow_blank=True, max_length=1200)


__all__ = [
    "InstructorAssignmentProposalResponseSerializer",
    "InstructorAssignmentProposalSerializer",
    "get_membership_display_name",
]
