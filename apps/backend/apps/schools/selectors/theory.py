"""Read queries for group theory classes and attendance."""

from decimal import Decimal

from django.db.models import Count, Q
from django.utils import timezone

from ..models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    SchoolStaffDataScope,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
    TheoryAttendance,
    TheoryAttendanceStatus,
    TheorySession,
)
from .branch_scope import apply_branch_scope_or_own
from .staff import apply_staff_scope


def is_theory_session_scope_narrowed_to_instructor(membership) -> bool:
    """Whether the scope below narrows this membership to their own classes.

    So the list endpoint can say why a result is empty without recomputing the rule.
    """
    return membership.data_scope == SchoolStaffDataScope.OWN


def apply_theory_session_scope(queryset, membership):
    """Narrow school-scoped theory classes to what ``membership`` may see.

    The school filter is the only tenant boundary here, and every rung also sees what it teaches: a lecturer is routinely named on a class filed under another branch.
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

    The candidate list's branch rule in reverse: a class that could mark them present is one they need the date of.
    """
    queryset = TheorySession.objects.filter(school=enrollment.school)
    if enrollment.branch_id is not None:
        queryset = queryset.filter(Q(branch__isnull=True) | Q(branch_id=enrollment.branch_id))
    return queryset.select_related("instructor", "instructor__user", "branch")


def get_theory_instructor_options(membership):
    """Staff ``membership`` can name as the instructor of a theory class.

    Active only, and the POST resolves through this same queryset so picker and write agree.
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

    The ordering is restated because Django drops it under these annotations, and pagination then has no stable boundaries.
    """
    return queryset.annotate(
        attendance_present_count=Count(
            "attendances",
            filter=Q(attendances__status=TheoryAttendanceStatus.PRESENT),
            distinct=True,
        ),
        attendance_marked_count=Count("attendances", distinct=True),
    ).order_by("-starts_at", "-id")


def theory_attendance_open(session, now=None) -> bool:
    # From the start, not the end, so a class in progress can be marked.
    return session.starts_at <= (now or timezone.now())


def get_session_attendance(session):
    return (
        TheoryAttendance.objects.filter(session=session)
        .select_related("enrollment", "enrollment__user")
        .order_by("enrollment__user__last_name", "enrollment__user__first_name")
    )


def get_attendance_candidates(session, membership):
    """Active enrollments of the school that can be marked for this class.

    The class's branch is the only narrowing: a class is not assigned per student, so a scope-narrowed lecturer would get an empty sheet.
    """
    queryset = CourseEnrollment.objects.filter(
        school=membership.school,
        status=CourseEnrollmentStatus.ACTIVE,
    ).select_related("user")
    if session.branch_id is not None:
        queryset = queryset.filter(Q(branch_id=session.branch_id) | Q(branch__isnull=True))
    return queryset.order_by("user__last_name", "user__first_name", "user__email")


# Without a register every theory figure is the school's own counter, and each
# document that prints one names that source in these words.
THEORY_COUNTER_SOURCE_LABEL = "z licznika szkoły, brak list obecności"
THEORY_COUNTER_SOURCE_SENTENCE = f"Godziny teorii {THEORY_COUNTER_SOURCE_LABEL}."


def theory_source_label(classes_held: int) -> str:
    return "" if classes_held > 0 else THEORY_COUNTER_SOURCE_LABEL


def get_theory_attendance_summary(enrollment):
    """What the attendance register says about one enrollment.

    The single measure of art. 27 ust. 4 attendance, where a ``total`` of zero means no register is kept rather than nothing attended.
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


# Art. 27 ust. 4: at least 80% of the course's planned theory.
THEORY_ATTENDANCE_THRESHOLD = Decimal("0.8")


def measured_theory_hours(enrollment, summary):
    """The register's hours, or the school's own counter when it keeps no register."""
    _, total, hours = summary
    return hours if total else enrollment.theory_done


def theory_attendance_ratio(enrollment, summary) -> Decimal:
    """Share of the planned theory attended, where a plan of zero hours counts as full.

    A share of the plan, not of the classes marked so far: two of two marked is not 100% of thirty hours.
    """
    required = Decimal(enrollment.theory_required or 0)
    if required <= 0:
        return Decimal(1)
    return Decimal(measured_theory_hours(enrollment, summary) or 0) / required


def get_theory_attendance_summaries(enrollments):
    """Batched `get_theory_attendance_summary`, one query for many enrollments.

    Keyed by enrolment id, a missing key meaning no attendance recorded.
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


def get_theory_session_for_response(session_pk):
    """One class as its own response prints it, straight after a write."""

    return TheorySession.objects.filter(pk=session_pk).select_related(
        "instructor", "instructor__user", "branch"
    )
