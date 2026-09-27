from django.db.models import Prefetch, Q
from django.utils import timezone

from ..models import (
    CourseDocument,
    CourseEnrollmentStatus,
    CourseInstructorAssignmentHistory,
    InstructorAssignmentProposal,
    InstructorAssignmentProposalStatus,
    SchoolStaffMembership,
)
from ..serializers.student_wait_estimates import (
    LONG_WAIT_LEVELS,
    classify_wait_estimate_level,
    get_instructor_active_students_counts,
)
from .enrollment_state import without_instructor_q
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
        get_school_student_enrollments(membership).filter(
            without_instructor_q(),
            status=CourseEnrollmentStatus.ACTIVE,
        )
    ).order_by("started_at", "created_at", "user__last_name", "user__first_name")


def get_school_preferred_instructor_queue_enrollments(membership, instructor):
    return with_waiting_instructor_queue_context(
        get_school_student_enrollments(membership).filter(
            without_instructor_q(),
            status=CourseEnrollmentStatus.ACTIVE,
            preferred_instructor=instructor,
        )
    ).order_by("started_at", "created_at", "user__last_name", "user__first_name")


def get_school_waiting_queue_summary_counts(queryset) -> dict[str, int]:
    """The queue tiles, counted over the whole queue.

    `longWaitCount` runs through the same classifier the rows use, because re-deriving the thresholds would put a tile and its rows on two rulebooks.
    """
    rows = list(
        queryset.values(
            "id",
            "started_at",
            "created_at",
            "preferred_instructor_id",
            "school_id",
        )
    )

    with_preference = sum(1 for row in rows if row["preferred_instructor_id"])
    with_active_proposal = (
        queryset.filter(
            active_instructor_proposal_q(prefix="instructor_assignment_proposals__"),
        )
        .distinct()
        .count()
    )

    today = timezone.localdate()
    by_instructor: dict[int, list[dict]] = {}
    for row in rows:
        if row["preferred_instructor_id"]:
            by_instructor.setdefault(row["preferred_instructor_id"], []).append(row)

    long_wait = 0
    # Both the memberships and their workloads are read for the whole queue at
    # once: per instructor, this was two queries the tile paid for every row.
    active_counts = get_instructor_active_students_counts(
        SchoolStaffMembership.objects.filter(id__in=by_instructor).select_related("user")
    )
    for instructor_id, queue in by_instructor.items():
        active_students = active_counts.get(instructor_id)
        # A preference pointing at a membership that is gone counts nobody.
        if active_students is None:
            continue

        # One ordering for the whole queue, so a position is read once instead of
        # asked per row.
        queue.sort(key=lambda entry: (entry["started_at"], entry["created_at"], entry["id"]))

        for position, entry in enumerate(queue, start=1):
            waiting_days = max((today - entry["started_at"]).days, 0) if entry["started_at"] else 0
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


def get_enrollment_instructor_history():
    """Who taught this learner before, newest change first."""

    return CourseInstructorAssignmentHistory.objects.select_related(
        "previous_instructor",
        "previous_instructor__user",
        "assigned_instructor",
        "assigned_instructor__user",
        "changed_by",
    ).order_by("-created_at", "-id")


def get_enrollment_instructor_proposals():
    """Every instructor change proposed on this learner, newest first.

    Both instructors on both sides of the change, because the card names who was asked to take over from whom.
    """

    return InstructorAssignmentProposal.objects.select_related(
        "proposed_instructor",
        "proposed_instructor__user",
        "previous_preferred_instructor",
        "previous_preferred_instructor__user",
        "previous_assigned_instructor",
        "previous_assigned_instructor__user",
        "created_by",
    ).order_by("-created_at", "-id")
