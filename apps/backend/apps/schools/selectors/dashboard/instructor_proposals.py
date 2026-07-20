"""Instructor proposal-related dashboard selectors."""

from django.utils import timezone

from ...capabilities import has_capability
from ...models import InstructorAssignmentProposal, InstructorAssignmentProposalStatus


def get_pending_instructor_assignment_proposals(membership):
    if not (
        has_capability(membership, "students:view")
        and has_capability(membership, "students:manage")
    ):
        return InstructorAssignmentProposal.objects.none()

    return (
        InstructorAssignmentProposal.objects.filter(
            school=membership.school,
            status=InstructorAssignmentProposalStatus.PENDING,
            expires_at__gt=timezone.now(),
        )
        .select_related(
            "enrollment",
            "enrollment__user",
            "proposed_instructor",
            "proposed_instructor__user",
            "previous_preferred_instructor",
            "previous_assigned_instructor",
            "previous_assigned_instructor__user",
            "created_by",
        )
        .order_by("expires_at", "created_at", "id")[:6]
    )
