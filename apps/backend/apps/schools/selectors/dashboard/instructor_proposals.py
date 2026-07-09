"""Instructor proposal-related dashboard selectors."""

from django.utils import timezone

from ...models import InstructorAssignmentProposal, InstructorAssignmentProposalStatus
from ...permissions import (
    STUDENT_VIEW_PERMISSION_KEYS,
    has_any_work_permission,
    has_work_permission,
)


def get_pending_instructor_assignment_proposals(membership):
    permissions = membership.permissions or {}
    if not (
        has_any_work_permission(permissions, STUDENT_VIEW_PERMISSION_KEYS)
        and has_work_permission(permissions, "canManageStudents")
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
