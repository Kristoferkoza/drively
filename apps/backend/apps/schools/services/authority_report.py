"""Reports a school owes the starosta under art. 27 ust. 1: pkt 1 and pkt 6.

The product generates the document and the school files it, because we do not pretend to an integration that does not exist. Pkt 3 and pkt 4 were removed rather than relabelled voluntary: both are repealed, and pkt 4 disclosed a graduate's PESEL and address without a basis.
"""

from datetime import date

from django.utils import timezone

from apps.common.day_bounds import get_local_day_bounds

from ..models import (
    CourseClosureReason,
    CourseEnrollment,
    CourseEnrollmentStatus,
    TheorySession,
)
from ..presenters.users import get_user_display_name
from .print_templates import working_layout_label

REPORT_VERSION = working_layout_label("zgłoszenie do starosty")


def _person_row(enrollment):
    user = enrollment.user
    return {
        "enrollmentUuid": enrollment.uuid,
        "fullName": get_user_display_name(user),
        "category": enrollment.category,
        "startedAt": enrollment.started_at,
    }


def build_participants_report(membership, *, intake_from=None, intake_to=None):
    """Art. 27 ust. 1 pkt 1: the participants of one course intake plus the date of its first class.

    The intake is the courses started from ``intake_from`` to ``intake_to``, one day unless the end is given. Without a start the list is every active course and the nearest class ahead, which the page warns cannot be filed.
    """
    enrollments = (
        CourseEnrollment.objects.filter(
            school=membership.school,
            status=CourseEnrollmentStatus.ACTIVE,
        )
        .select_related("user")
        .order_by("user__last_name", "user__first_name", "user__email")
    )
    # A theory session belongs to the school, not to a course, so the intake's
    # first class is the first one on or after the day it started.
    sessions_from = timezone.now()
    if intake_from is not None:
        # A course can be entered ahead of its start, so a later intake is already on file.
        intake_to = intake_to or intake_from
        enrollments = enrollments.filter(started_at__range=(intake_from, intake_to))
        sessions_from = get_local_day_bounds(intake_from)[0]
    first_session = (
        TheorySession.objects.filter(
            school=membership.school,
            starts_at__gte=sessions_from,
        )
        .order_by("starts_at")
        .first()
    )
    participants = [_person_row(enrollment) for enrollment in enrollments]

    return {
        "schoolName": membership.school.name,
        "generatedAt": timezone.now(),
        "reportVersion": REPORT_VERSION,
        "legalBasis": "art. 27 ust. 1 pkt 1 ustawy o kierujących pojazdami",
        "intakeFrom": intake_from,
        "intakeTo": intake_to,
        "participantCount": len(participants),
        "firstSession": (
            {
                "topic": first_session.topic,
                "location": first_session.location,
                "startsAt": first_session.starts_at,
            }
            if first_session
            else None
        ),
        "participants": participants,
    }


def build_annual_report(membership, *, year):
    """Art. 27 ust. 1 pkt 6: what the school ran during one calendar year.

    Counted from the enrolment dates, and a course still running at the turn of the year says so rather than being forced into a closed shape.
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

    # The running year is always offered, so the next report can be followed before it is due.
    this_year = timezone.localdate().year
    years = {this_year, this_year - 1}
    courses = CourseEnrollment.objects.filter(school=membership.school).order_by()
    for field in ("started_at__year", "closed_at__year"):
        years.update(courses.values_list(field, flat=True).distinct())

    return {
        "schoolName": membership.school.name,
        "generatedAt": timezone.now(),
        "reportVersion": REPORT_VERSION,
        "legalBasis": "art. 27 ust. 1 pkt 6 ustawy o kierujących pojazdami",
        "year": year,
        "deadline": date(year + 1, 1, 31),
        "availableYears": sorted(
            (item for item in years if item and item <= this_year), reverse=True
        ),
        "categories": categories,
        "startedTotal": sum(row["startedCount"] for row in categories),
        "closedTotal": sum(row["closedCount"] for row in categories),
    }
