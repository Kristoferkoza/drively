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
from ..models.choices import SchoolStaffDataScope
from .branch_scope import apply_branch_scope_or_own
from .staff import apply_staff_scope


def is_theory_session_scope_narrowed_to_instructor(membership) -> bool:
    """Whether ``apply_theory_session_scope`` narrows this membership to their own classes.

    Single source of truth for the branch `apply_theory_session_scope` takes, so
    the list endpoint can tell the panel *why* an empty result happened (an
    instructor with no classes assigned, not a school with none scheduled)
    without recomputing the rule and risking the two drifting apart
    (QA-WEB-055).
    """
    return membership.data_scope == SchoolStaffDataScope.OWN


def apply_theory_session_scope(queryset, membership):
    """Narrow school-scoped theory classes to what ``membership`` may see.

    Callers must have filtered by the membership's school already, the same
    contract ``apply_branch_scope`` states. It matters more here than it reads:
    `TheorySession` is deliberately outside the row-level security floor (the
    class itself carries no personal data), so that filter is the only tenant
    boundary, and the ``instructor`` half below narrows by membership rather
    than by school.

    ``SCHOOL`` sees the school, ``BRANCHES`` sees its branches' classes **or the
    ones they teach**, ``OWN`` sees the classes they teach.

    The ``return queryset`` this replaces was a fail-open, and a wider one than
    it looked: a membership the role vocabulary did not describe skipped even
    the branch filter, so it saw more theory classes than the branch office
    whose scope was explicit.

    QA-42: `BRANCHES` also reaches a class this membership is named on, which
    is what the scope ladder in `docs/development/permissions.md` promises,
    "these branches or my own rows". A class takes its branch from the office
    that plans it, and a school-wide planner may name any instructor of the
    school (a branch-scoped planner names only their own branches' staff,
    QA-28), so a lecturer is routinely named on a class filed elsewhere.
    Without the second half of that ladder they met a 404 on the attendance
    sheet of a class they were standing in front of, and the office had no way
    to fix it short of moving the class. The branch half alone also put
    `BRANCHES` below `OWN`, which is not what a cascade means.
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


def get_theory_instructor_options(membership):
    """Staff ``membership`` can name as the instructor of a theory class.

    Only active memberships are offered: someone whose membership lapsed does
    not belong in a scheduling picker, even though a class already assigned to
    them keeps pointing at that membership until the record itself changes.
    Narrowed by the planner's reach through ``apply_staff_scope`` (QA-28): a
    branch-scoped office names its branches' staff, not the whole school's.
    The POST that pins the instructor resolves through the same queryset, so
    the picker and the write agree.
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
    capacity or enrolment-into-a-group. Deliberately not narrowed by the
    filler's ``data_scope`` either (QA-27, owner's ruling of 2026-09-05): a
    class is not assigned per student, so an OWN lecturer would get an empty
    sheet. The branch of the class is the only narrowing; see
    ``docs/development/permissions.md``.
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
