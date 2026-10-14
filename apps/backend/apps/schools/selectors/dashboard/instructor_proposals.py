"""Instructor proposal-related dashboard selectors."""

from ...capabilities import can_manage_student_assignments
from ...models import InstructorAssignmentProposal
from ..student_instructor_queue import active_instructor_proposal_q
from ..students import get_scoped_enrollment_ids


def get_pending_instructor_assignment_proposals(membership):
    if not can_manage_student_assignments(membership):
        return InstructorAssignmentProposal.objects.none()

    return (
        InstructorAssignmentProposal.objects.filter(
            active_instructor_proposal_q(),
            school=membership.school,
            enrollment__in=get_scoped_enrollment_ids(membership),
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
        .order_by("expires_at", "created_at", "id")
    )
