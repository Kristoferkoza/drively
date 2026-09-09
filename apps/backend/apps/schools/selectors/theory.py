"""Read queries for group theory classes and attendance."""

from django.db.models import Count, Q

from ..models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
    TheoryAttendance,
    TheoryAttendanceStatus,
    TheorySession,
)
from ..models.choices import SchoolStaffDataScope
from .branch_scope import apply_branch_scope_or_own
from .staff import apply_staff_scope


def is_theory_session_scope_narrowed_to_instructor(membership) -> bool:
    """Whether the scope below narrows this membership to their own classes.

    Read by the list endpoint so it can tell the panel why a result is empty,
    without recomputing the rule and drifting from it.
    """
    return membership.data_scope == SchoolStaffDataScope.OWN


def apply_theory_session_scope(queryset, membership):
    """Narrow school-scoped theory classes to what ``membership`` may see.

    The caller must have filtered by school already, and here that matters
    more than usual: `TheorySession` sits outside the row-level security floor,
    because the class itself carries no personal data, so that filter is the
    only tenant boundary.

    ``SCHOOL`` sees the school, ``BRANCHES`` sees its branches' classes or the
    ones it teaches, ``OWN`` sees the ones it teaches. A lecturer is routinely
    named on a class filed under another branch, so without the second half of
    that ladder they meet a 404 on the attendance sheet of a class they are
    standing in front of.
    """
    scope = membership.data_scope
    if scope == SchoolStaffDataScope.SCHOOL:
        return queryset
    if scope == SchoolStaffDataScope.BRANCHES:
        return apply_branch_scope_or_own(queryset, membership, owner_field="instructor")
    return queryset.filter(instructor=membership)


def get_school_theory_sessions(membership):
    return apply_theory_session_scope(
        TheorySession.objects.filter(school=membership.school),
        membership,
    ).select_related("instructor", "instructor__user", "branch")


def get_enrollment_theory_sessions(enrollment):
    """Theory classes an enrollment's own student needs the date and place of.

    Mirrors `get_attendance_candidates`'s branch rule in reverse: a class that
    could mark this enrollment present is one whose date the student needs
    beforehand. Same "no home branch yet" fallback as the candidate list.
    """
    queryset = TheorySession.objects.filter(school=enrollment.school)
    if enrollment.branch_id is not None:
        queryset = queryset.filter(Q(branch__isnull=True) | Q(branch_id=enrollment.branch_id))
    return queryset.select_related("instructor", "instructor__user", "branch")


def get_theory_instructor_options(membership):
    """Staff ``membership`` can name as the instructor of a theory class.

    Active memberships only, though a class already assigned to a lapsed one
    keeps pointing at it. Narrowed by the planner's own reach, and the POST
    resolves through this same queryset so picker and write agree.
    """
    return (
        apply_staff_scope(
            SchoolStaffMembership.objects.filter(
                school=membership.school, status=SchoolStaffMembershipStatus.ACTIVE
            ),
            membership,
        )
        .select_related("user")
        .order_by("user__last_name", "user__first_name", "user__email")
    )


def with_attendance_counts(queryset):
    """Annotate present and absent counts so a list row can show turnout.

    Django drops `TheorySession.Meta.ordering` once these annotations are
    applied, so the ordering is restated: without it pagination has no stable
    page boundaries.
    """
    return queryset.annotate(
        attendance_present_count=Count(
            "attendances",
            filter=Q(attendances__status=TheoryAttendanceStatus.PRESENT),
            distinct=True,
        ),
        attendance_marked_count=Count("attendances", distinct=True),
    ).order_by("-starts_at", "-id")


def get_session_attendance(session):
    return (
        TheoryAttendance.objects.filter(session=session)
        .select_related("enrollment", "enrollment__user")
        .order_by("enrollment__user__last_name", "enrollment__user__first_name")
    )


def get_attendance_candidates(session, membership):
    """Active enrollments of the school that can be marked for this class.

    Everyone active is a candidate: the product keeps plain attendance, with no
    groups or capacity. Not narrowed by the filler's ``data_scope`` either,
    because a class is not assigned per student and an OWN lecturer would get
    an empty sheet. The class's branch is the only narrowing.
    """
    queryset = CourseEnrollment.objects.filter(
        school=membership.school,
        status=CourseEnrollmentStatus.ACTIVE,
    ).select_related("user")
    if session.branch_id is not None:
        queryset = queryset.filter(Q(branch_id=session.branch_id) | Q(branch__isnull=True))
    return queryset.order_by("user__last_name", "user__first_name", "user__email")


def get_theory_attendance_summary(enrollment):
    """What the attendance register says about one enrollment.

    Returns ``(present, total, attended_hours)`` and is the single measure of
    art. 27 ust. 4 attendance, read by the readiness checklist, the certificate
    gate and course closure. A ``total`` of zero means no register is kept for
    this student, which is not the same as attending nothing.
    """
    records = list(
        TheoryAttendance.objects.filter(enrollment=enrollment)
        .select_related("session")
        .values_list("status", "session__starts_at", "session__ends_at")
    )
    total = len(records)
    present = 0
    attended_seconds = 0
    for status, starts_at, ends_at in records:
        if status != TheoryAttendanceStatus.PRESENT:
            continue
        present += 1
        attended_seconds += max((ends_at - starts_at).total_seconds(), 0)

    return present, total, round(attended_seconds / 3600)


def get_theory_attendance_summaries(enrollments):
    """Batched `get_theory_attendance_summary`, one query for many enrollments.

    A roster page reads it once per row, so the single-enrollment version would
    run a query per row on screen. Keyed by enrollment id, a missing key
    meaning no attendance recorded.
    """
    enrollment_ids = [enrollment.id for enrollment in enrollments]
    if not enrollment_ids:
        return {}

    records = TheoryAttendance.objects.filter(enrollment_id__in=enrollment_ids).values_list(
        "enrollment_id", "status", "session__starts_at", "session__ends_at"
    )

    totals = {}
    presents = {}
    attended_seconds = {}
    for enrollment_id, status, starts_at, ends_at in records:
        totals[enrollment_id] = totals.get(enrollment_id, 0) + 1
        if status == TheoryAttendanceStatus.PRESENT:
            presents[enrollment_id] = presents.get(enrollment_id, 0) + 1
            attended_seconds[enrollment_id] = attended_seconds.get(enrollment_id, 0) + max(
                (ends_at - starts_at).total_seconds(), 0
            )

    return {
        enrollment_id: (
            presents.get(enrollment_id, 0),
            total,
            round(attended_seconds.get(enrollment_id, 0) / 3600),
        )
        for enrollment_id, total in totals.items()
    }


def get_enrollment_theory_attendance(enrollment):
    return (
        TheoryAttendance.objects.filter(enrollment=enrollment)
        .select_related("session")
        .order_by("-session__starts_at", "-id")
    )
