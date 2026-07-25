"""Read queries for group theory classes and attendance (L26-TEO-01)."""

from django.db.models import Count, Prefetch, Q

from ..models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    TheoryAttendance,
    TheoryAttendanceStatus,
    TheorySession,
)
from .branch_scope import apply_branch_scope
from .object_scope import has_school_wide_scope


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
    from ..permissions import get_role_attributes

    if get_role_attributes(membership)["is_instructor"]:
        return queryset.filter(instructor=membership)
    return queryset


def get_school_theory_sessions(membership):
    return apply_theory_session_scope(
        TheorySession.objects.filter(school=membership.school),
        membership,
    ).select_related("instructor", "instructor__user", "branch")


def with_attendance_counts(queryset):
    """Annotate present/absent counts so a list row can show turnout."""
    return queryset.annotate(
        attendance_present_count=Count(
            "attendances",
            filter=Q(attendances__status=TheoryAttendanceStatus.PRESENT),
            distinct=True,
        ),
        attendance_marked_count=Count("attendances", distinct=True),
    )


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


def get_enrollment_theory_attendance(enrollment):
    return (
        TheoryAttendance.objects.filter(enrollment=enrollment)
        .select_related("session")
        .order_by("-session__starts_at", "-id")
    )


def with_session_attendance(queryset, enrollment):
    """Prefetch one enrollment's attendance onto a session queryset."""
    return queryset.prefetch_related(
        Prefetch(
            "attendances",
            queryset=TheoryAttendance.objects.filter(enrollment=enrollment),
            to_attr="prefetched_enrollment_attendance",
        )
    )
