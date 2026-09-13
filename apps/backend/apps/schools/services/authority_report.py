"""Reports a school owes the starosta under art. 27 ust. 1: pkt 1 and pkt 6.

The product generates the document and the school files it, because we do not pretend to an integration that does not exist. Pkt 3 and pkt 4 were removed rather than relabelled voluntary: both are repealed, and pkt 4 disclosed a graduate's PESEL and address without a basis.
"""

from django.utils import timezone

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

    # the oldest session ever, unfiltered, is not "the first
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


ANNUAL_REPORT_DEADLINE = "31 stycznia"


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
