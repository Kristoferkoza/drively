"""Reports a school owes the starosta (L26-LEX-04).

Art. 27 ust. 1 ustawy o kierujących pojazdami obliges the head of a driving
school to notify the starosta:

* pkt 1, the list of course participants and the date of the first class, no
  later than the next working day after the course starts,
* pkt 6, an annual report on the courses run, by 31 January.

The product generates the document; the school files it. That mirrors the
existing decision on PKK: we do not pretend to have an integration that does
not exist, and a generated document a human files is worth more than an
integration nobody can use yet.

Pkt 3 and pkt 4 used to live here too, reporting internal exam dates and
completed participants' data. QA-PRAWO-001 found both provisions repealed
(uchylony) in the current consolidated text, and pkt 4 additionally disclosed
a graduate's PESEL, date and place of birth and address to the starosta
without a valid legal basis once the repeal took effect. The owner decided to
remove both reports rather than relabel them as voluntary.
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
