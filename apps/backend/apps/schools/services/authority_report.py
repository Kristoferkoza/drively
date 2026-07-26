"""Reports a school owes the starosta (L26-LEX-04).

Art. 27 ust. 1 ustawy o kierujących pojazdami obliges the head of a driving
school to notify the starosta:

* pkt 1 — the list of course participants and the date of the first class, no
  later than the next working day after the course starts,
* pkt 3 — the date of the internal exam, three days ahead,
* pkt 4 — participants' data within 14 days of the course ending.

The product generates the document; the school files it. That mirrors the
existing decision on PKK: we do not pretend to have an integration that does
not exist, and a generated document a human files is worth more than an
integration nobody can use yet.

This slice covers pkt 1 and pkt 3 — both are about courses that are running,
which is what the panel knows today. Pkt 4 needs the course-completion event
the product does not have yet (see the DOC-08 note in the queue).
"""

from django.utils import timezone

from ..models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    TheorySession,
)

REPORT_VERSION = (
    "zgłoszenie do starosty · układ roboczy v1 (2026-07) — "
    "oczekuje na potwierdzenie praktyków OSK"
)


def _person_row(enrollment):
    user = enrollment.user
    return {
        "enrollmentUuid": enrollment.uuid,
        "fullName": f"{user.first_name} {user.last_name}".strip() or user.email,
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

    first_session = (
        TheorySession.objects.filter(school=membership.school).order_by("starts_at").first()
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
