"""Reports a school owes the starosta (L26-LEX-04).

Art. 27 ust. 1 ustawy o kierujących pojazdami obliges the head of a driving
school to notify the starosta:

* pkt 1, the list of course participants and the date of the first class, no
  later than the next working day after the course starts,
* pkt 3, the date of the internal exam, three days ahead,
* pkt 4, participants' data within 14 days of the course ending,
* pkt 6, an annual report on the courses run, by 31 January.

The product generates the document; the school files it. That mirrors the
existing decision on PKK: we do not pretend to have an integration that does
not exist, and a generated document a human files is worth more than an
integration nobody can use yet.

Pkt 4 reports on courses that have ended. It reads the closing event added in
L26-KUR-03: the 14-day clock starts the day training ends or is interrupted, and
a report that could not name that moment could not name the deadline either.
"""

from datetime import timedelta

from django.utils import timezone

from ..models import (
    CourseClosureReason,
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    TheorySession,
)
from ..presenters.users import get_user_display_name
from .print_templates import working_layout_label

REPORTING_WINDOW_DAYS = 14
# How far back the pkt 4 report looks. The obligation itself lasts 14 days; the
# extra fortnight keeps a missed one visible instead of quietly ageing it out.
# The product does not track what a school has already filed, so a list that ran
# forever would soon be mostly filed cases and nobody would read it.
REPORTING_LOOKBACK_DAYS = 30

REPORT_VERSION = working_layout_label("zgłoszenie do starosty")


def _person_row(enrollment):
    user = enrollment.user
    return {
        "enrollmentUuid": enrollment.uuid,
        "fullName": get_user_display_name(user),
        "category": enrollment.category,
        "startedAt": enrollment.started_at,
    }


def build_participants_report(membership):
    """Art. 27 ust. 1 pkt 1: participants plus the date of the first class."""
    enrollments = (
        CourseEnrollment.objects.filter(
            school=membership.school,
            status=CourseEnrollmentStatus.ACTIVE,
        )
        .select_related("user")
        .order_by("user__last_name", "user__first_name", "user__email")
    )

    # QA-PRAWO-005: the oldest session ever, unfiltered, is not "the first
    # class" of a course starting today; the nearest upcoming one is.
    first_session = (
        TheorySession.objects.filter(
            school=membership.school,
            starts_at__gte=timezone.now(),
        )
        .order_by("starts_at")
        .first()
    )

    return {
        "schoolName": membership.school.name,
        "generatedAt": timezone.now(),
        "reportVersion": REPORT_VERSION,
        "legalBasis": "art. 27 ust. 1 pkt 1 ustawy o kierujących pojazdami",
        "firstSession": (
            {
                "topic": first_session.topic,
                "location": first_session.location,
                "startsAt": first_session.starts_at,
            }
            if first_session
            else None
        ),
        "participants": [_person_row(enrollment) for enrollment in enrollments],
    }


def build_internal_exam_report(membership):
    """Art. 27 ust. 1 pkt 3: upcoming internal exams, reported three days ahead."""
    exams = (
        CourseExam.objects.filter(
            school=membership.school,
            kind=CourseExamKind.INTERNAL,
            status=CourseExamStatus.SCHEDULED,
            scheduled_at__gte=timezone.now(),
        )
        .select_related("enrollment", "enrollment__user")
        .order_by("scheduled_at")
    )

    return {
        "schoolName": membership.school.name,
        "generatedAt": timezone.now(),
        "reportVersion": REPORT_VERSION,
        "legalBasis": "art. 27 ust. 1 pkt 3 ustawy o kierujących pojazdami",
        "exams": [
            {
                "examUuid": exam.uuid,
                "fullName": (
                    f"{exam.enrollment.user.first_name} {exam.enrollment.user.last_name}".strip()
                    or exam.enrollment.user.email
                ),
                "category": exam.enrollment.category,
                "type": exam.type,
                "scheduledAt": exam.scheduled_at,
            }
            for exam in exams
        ],
    }


def build_completed_participants_report(membership):
    """Art. 27 ust. 1 pkt 4: participants' data within 14 days of the course end.

    The window is anchored on the closing date, so the report says how many days
    are left rather than leaving the school to count. Entries whose deadline has
    already passed stay on the list and are marked: hiding a missed obligation
    would be the one thing worse than missing it.
    """
    now = timezone.now()
    enrollments = (
        CourseEnrollment.objects.filter(
            school=membership.school,
            closed_at__gte=now - timedelta(days=REPORTING_LOOKBACK_DAYS),
        )
        .select_related("user")
        .order_by("-closed_at")
    )

    closure_labels = dict(CourseClosureReason.choices)
    today = timezone.localdate(now)
    participants = []
    for enrollment in enrollments:
        deadline = enrollment.closed_at + timedelta(days=REPORTING_WINDOW_DAYS)
        # Both dates in Europe/Warsaw: `.date()` on a UTC-aware value still
        # reads yesterday between local midnight and 02:00, so a school
        # opening the report after midnight saw one day more than the
        # calendar on its wall gives it.
        deadline_date = timezone.localdate(deadline)
        days_left = (deadline_date - today).days
        participants.append(
            {
                **_person_row(enrollment),
                "closedAt": enrollment.closed_at,
                "closureReasonLabel": closure_labels.get(enrollment.closure_reason, ""),
                "reportingDeadline": deadline,
                "daysLeft": days_left,
                # The 14-day window is a day-granularity obligation, so it
                # survives until the end of its last day. Comparing the raw
                # instant here (QA-WEB-079) made two courses closed on the
                # same calendar day disagree on whether the deadline had
                # passed, purely because of the minute each was closed.
                "isOverdue": days_left < 0,
            }
        )

    return {
        "schoolName": membership.school.name,
        "generatedAt": now,
        "reportVersion": REPORT_VERSION,
        "legalBasis": "art. 27 ust. 1 pkt 4 ustawy o kierujących pojazdami",
        "reportingWindowDays": REPORTING_WINDOW_DAYS,
        "lookbackDays": REPORTING_LOOKBACK_DAYS,
        "participants": participants,
    }


ANNUAL_REPORT_DEADLINE = "31 stycznia"


def build_annual_report(membership, *, year):
    """Art. 27 ust. 1 pkt 6: what the school ran during one calendar year.

    Counted from the enrollment dates rather than from a separate register: a
    course that started is a course that started, and a second place to record
    it would only be a second place to get it wrong.

    A course still running at the turn of the year appears as started and not
    yet finished, that is the truth about it, and the report says so instead of
    forcing every row into a closed/completed shape.
    """
    started = CourseEnrollment.objects.filter(
        school=membership.school,
        started_at__year=year,
    ).select_related("user")
    closed = CourseEnrollment.objects.filter(
        school=membership.school,
        closed_at__year=year,
    ).select_related("user")

    by_category = {}
    for enrollment in started:
        row = by_category.setdefault(
            enrollment.category,
            {
                "category": enrollment.category,
                "startedCount": 0,
                "closedCount": 0,
                "completedCount": 0,
                "interruptedCount": 0,
            },
        )
        row["startedCount"] += 1

    for enrollment in closed:
        row = by_category.setdefault(
            enrollment.category,
            {
                "category": enrollment.category,
                "startedCount": 0,
                "closedCount": 0,
                "completedCount": 0,
                "interruptedCount": 0,
            },
        )
        row["closedCount"] += 1
        if enrollment.closure_reason == CourseClosureReason.COMPLETED:
            row["completedCount"] += 1
        elif enrollment.closure_reason == CourseClosureReason.INTERRUPTED:
            row["interruptedCount"] += 1

    categories = sorted(by_category.values(), key=lambda row: row["category"])

    return {
        "schoolName": membership.school.name,
        "generatedAt": timezone.now(),
        "reportVersion": REPORT_VERSION,
        "legalBasis": "art. 27 ust. 1 pkt 6 ustawy o kierujących pojazdami",
        "year": year,
        "deadline": ANNUAL_REPORT_DEADLINE,
        "categories": categories,
        "startedTotal": sum(row["startedCount"] for row in categories),
        "closedTotal": sum(row["closedCount"] for row in categories),
    }
