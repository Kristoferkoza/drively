from django.db.models import Prefetch, Q
from django.utils import timezone

from ..models import (
    CourseDocument,
    InstructorAssignmentProposal,
    InstructorAssignmentProposalStatus,
)
from .enrollment_state import waiting_for_instructor_q
from .student_wait_estimates import (
    LONG_WAIT_LEVELS,
    classify_wait_estimate_level,
    get_instructor_active_students_counts,
    waiting_queues,
)
from .students import get_school_student_enrollments


# The one rule for a proposal the learner can still answer. The sweep that marks
# it EXPIRED runs only when some views open, so every read checks the deadline.
def active_instructor_proposal_q(now=None, prefix=""):
    return Q(
        **{
            f"{prefix}status": InstructorAssignmentProposalStatus.PENDING,
            f"{prefix}expires_at__gt": now or timezone.now(),
        }
    )


def instructor_proposal_is_active(proposal, now=None):
    return proposal.status == InstructorAssignmentProposalStatus.PENDING and (
        proposal.expires_at > (now or timezone.now())
    )


def get_active_instructor_assignment_proposal_queryset():
    return InstructorAssignmentProposal.objects.filter(
        active_instructor_proposal_q(),
    ).select_related(
        "proposed_instructor",
        "proposed_instructor__user",
        "created_by",
    )


def with_waiting_instructor_queue_context(queryset):
    return queryset.prefetch_related(
        "installments",
        Prefetch(
            "instructor_assignment_proposals",
            queryset=get_active_instructor_assignment_proposal_queryset().order_by(
                "expires_at",
                "created_at",
                "id",
            ),
            to_attr="prefetched_active_instructor_assignment_proposals",
        ),
        Prefetch(
            "documents",
            queryset=CourseDocument.objects.order_by("type", "id"),
            to_attr="prefetched_course_documents",
        ),
    )


def get_school_waiting_instructor_enrollments(membership):
    return with_waiting_instructor_queue_context(
        get_school_student_enrollments(membership).filter(waiting_for_instructor_q())
    ).order_by("started_at", "created_at", "user__last_name", "user__first_name")


def get_school_preferred_instructor_queue_enrollments(membership, instructor):
    return with_waiting_instructor_queue_context(
        get_school_student_enrollments(membership).filter(
            waiting_for_instructor_q(),
            preferred_instructor=instructor,
        )
    ).order_by("started_at", "created_at", "user__last_name", "user__first_name")


def get_school_waiting_queue_summary_counts(queryset) -> dict[str, int]:
    """The queue tiles, counted over the whole queue.

    `longWaitCount` runs through the classifier and the school-wide queues the rows use, so a reader narrowed to a branch counts the places its rows show, not their rank among what it sees.
    """
    rows = [
        row
        for row in queryset.values("id", "preferred_instructor_id", "school_id")
        if row["preferred_instructor_id"]
    ]

    with_preference = len(rows)
    with_active_proposal = (
        queryset.filter(
            active_instructor_proposal_q(prefix="instructor_assignment_proposals__"),
        )
        .distinct()
        .count()
    )

    today = timezone.localdate()
    counted = {row["id"] for row in rows}
    keys = {(row["school_id"], row["preferred_instructor_id"]) for row in rows}

    long_wait = 0
    # Both the memberships and their workloads are read for the whole queue at
    # once: per instructor, this was two queries the tile paid for every row.
    active_counts = get_instructor_active_students_counts({instructor for _, instructor in keys})
    for (_school_id, instructor_id), queue in waiting_queues(keys).items():
        active_students = active_counts.get(instructor_id)
        # A preference pointing at a membership that is gone counts nobody.
        if active_students is None:
            continue

        for position, (started_at, _created_at, enrollment_id) in enumerate(queue, start=1):
            if enrollment_id not in counted:
                continue
            waiting_days = max((today - started_at).days, 0) if started_at else 0
            level = classify_wait_estimate_level(
                waiting_days=waiting_days,
                queue_position=position,
                instructor_active_students_count=active_students,
            )
            if level in LONG_WAIT_LEVELS:
                long_wait += 1

    return {
        "withPreferenceCount": with_preference,
        "withActiveProposalCount": with_active_proposal,
        "longWaitCount": long_wait,
    }


def get_instructor_assignment_proposal():
    """One instructor-assignment proposal, with both sides of the change named."""

    return InstructorAssignmentProposal.objects.select_related(
        "enrollment",
        "enrollment__school",
        "previous_assigned_instructor",
        "proposed_instructor",
        "proposed_instructor__user",
    )
