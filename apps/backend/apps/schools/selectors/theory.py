"""Read queries for group theory classes and attendance (L26-TEO-01)."""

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
from .branch_scope import apply_branch_scope
from .object_scope import has_school_wide_scope


def is_theory_session_scope_narrowed_to_instructor(membership) -> bool:
    """Whether ``apply_theory_session_scope`` narrows this membership to their own classes.

    Single source of truth for the branch `apply_theory_session_scope` takes, so
    the list endpoint can tell the panel *why* an empty result happened (an
    instructor with no classes assigned, not a school with none scheduled)
    without recomputing the rule and risking the two drifting apart
    (QA-WEB-055).
    """
    if has_school_wide_scope(membership):
        return False
    from ..permissions import get_role_attributes

    return get_role_attributes(membership)["is_instructor"]


def apply_theory_session_scope(queryset, membership):
    """Narrow school-scoped theory classes to what ``membership`` may see.

    Office and management see the school (branch scope still applies to an
    office member assigned to branches); an instructor sees the classes they
    teach. A theory class is school-wide business, so the fallback for a
    membership no role describes is the school, matching the student roster
    (L26-KUR-01).
    """
    if has_school_wide_scope(membership):
        return apply_branch_scope(queryset, membership)
    if is_theory_session_scope_narrowed_to_instructor(membership):
        return queryset.filter(instructor=membership)
    return queryset


def get_school_theory_sessions(membership):
    return apply_theory_session_scope(
        TheorySession.objects.filter(school=membership.school),
        membership,
    ).select_related("instructor", "instructor__user", "branch")


def get_enrollment_theory_sessions(enrollment):
    """Theory classes an enrollment's own student needs the date and place of.

    Mirrors `get_attendance_candidates`'s branch rule in reverse: a session that
    could mark this enrollment present is a session whose date and place the
    student needs before it happens, not only after the register is filled in
    (QA-WEB-059). Scoped to the enrollment's own school, with the same
    "no home branch yet" fallback the candidate list uses, so an enrollment
    never reaches another school's schedule.
    """
    queryset = TheorySession.objects.filter(school=enrollment.school)
    if enrollment.branch_id is not None:
        queryset = queryset.filter(Q(branch__isnull=True) | Q(branch_id=enrollment.branch_id))
    return queryset.select_related("instructor", "instructor__user", "branch")


def get_theory_instructor_options(school):
    """Staff who can be named the instructor of a theory class.

    Only active memberships are offered: someone whose membership lapsed does
    not belong in a scheduling picker, even though a class already assigned to
    them keeps pointing at that membership until the record itself changes.
    """
    return (
        SchoolStaffMembership.objects.filter(
            school=school, status=SchoolStaffMembershipStatus.ACTIVE
        )
        .select_related("user")
        .order_by("user__last_name", "user__first_name", "user__email")
    )


def with_attendance_counts(queryset):
    """Annotate present/absent counts so a list row can show turnout.

    Django drops `TheorySession.Meta.ordering` once these two
    ``Count(..., distinct=True)`` annotations are applied (QA-WEB-056), so the
    ordering is restated explicitly here rather than left to the default: a
    schedule with no guaranteed order is not a schedule, and slicing an
    unordered queryset for pagination has no guarantee of stable page
    boundaries either.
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

    Everyone active is a candidate rather than a pre-built group roster: the
    owner's 2026-07-16 decision keeps this at plain attendance, without groups,
    capacity or enrolment-into-a-group.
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

    Returns ``(present, total, attended_hours)``. This is the single measure of
    art. 27 ust. 4 attendance: the readiness checklist reports it, the
    certificate gate decides on it and course closure snapshots the hours from
    it. Before this existed each of the three read ``theory_done``, a counter
    the product stopped writing when L26-TEO-01 replaced it with the register,
    so a student present at every class still measured 0%.

    ``total`` of zero means the school keeps no register for this student
    (online theory, or a school that has not adopted it), a different statement
    from "attended nothing", and the callers treat it as such.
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

    A roster page reads this summary once per row; calling the single-enrollment
    version there would run one attendance query per row on screen (QA-DATA-002).
    Returns a dict keyed by enrollment id, same `(present, total, attended_hours)`
    shape, missing keys meaning no attendance recorded at all.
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
