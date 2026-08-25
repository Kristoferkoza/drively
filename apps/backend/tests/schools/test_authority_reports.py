"""L26-LEX-04, the reports a school owes the starosta.

Art. 27 ust. 1: the list of participants with the date of the first class
(pkt 1), the date of an internal exam three days ahead (pkt 3) and the data of
participants within 14 days of the course ending (pkt 4). The product generates
the document; the school files it, the same decision as PKK.
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseClosureReason,
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    TheorySession,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

PARTICIPANTS_URL = "/api/v1/schools/memberships/{uuid}/authority-reports/participants/"
EXAMS_URL = "/api/v1/schools/memberships/{uuid}/authority-reports/internal-exams/"
ANNUAL_URL = "/api/v1/schools/memberships/{uuid}/authority-reports/annual/"
COMPLETED_URL = "/api/v1/schools/memberships/{uuid}/authority-reports/completed-participants/"


def _school_with_manager(name):
    school = create_school(name)
    user = create_user(f"authority-{school.pk}@example.com")
    create_membership(user, school, MANAGER_WORK_PERMISSIONS, position="Kierownik")
    client = authenticated_client(user)
    return school, client


def _enrollment(school, slug, last_name="Kursant", status="ACTIVE"):
    return CourseEnrollment.objects.create(
        user=create_user(f"authority-student-{slug}@example.com", last_name=last_name),
        school=school,
        category="B",
        course_label="Standardowy",
        status=status,
        started_at=date(2026, 1, 10),
    )


def test_the_participants_report_lists_active_students_and_the_first_class():
    school, client = _school_with_manager("OSK Starosta Lista")
    _enrollment(school, "a", "Abacki")
    _enrollment(school, "b", "Babacki")
    _enrollment(school, "inactive", "Nieaktywny", status="INACTIVE")
    starts_at = timezone.now() + timedelta(days=2)
    TheorySession.objects.create(
        school=school,
        topic="Zajęcia wprowadzające",
        location="Sala 1",
        starts_at=starts_at,
        ends_at=starts_at + timedelta(hours=2),
    )

    response = client.get(PARTICIPANTS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    names = [row["fullName"] for row in response.data["participants"]]
    assert len(names) == 2
    assert all("Nieaktywny" not in name for name in names)
    assert response.data["firstSession"]["topic"] == "Zajęcia wprowadzające"
    assert response.data["legalBasis"].startswith("art. 27 ust. 1 pkt 1")


def test_the_participants_report_ignores_theory_sessions_already_in_the_past():
    """QA-PRAWO-005: the oldest session the school ever ran is not "the first
    class" of a course starting today; the nearest upcoming one is."""
    school, client = _school_with_manager("OSK Starosta Historia")
    _enrollment(school, "a")
    past_starts_at = timezone.now() - timedelta(days=30)
    TheorySession.objects.create(
        school=school,
        topic="Zajęcia archiwalne",
        location="Sala 1",
        starts_at=past_starts_at,
        ends_at=past_starts_at + timedelta(hours=2),
    )
    upcoming_starts_at = timezone.now() + timedelta(days=5)
    TheorySession.objects.create(
        school=school,
        topic="Zajęcia wprowadzające",
        location="Sala 2",
        starts_at=upcoming_starts_at,
        ends_at=upcoming_starts_at + timedelta(hours=2),
    )

    response = client.get(PARTICIPANTS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["firstSession"]["topic"] == "Zajęcia wprowadzające"


def test_the_participants_report_says_when_no_class_is_planned():
    """A school that has not scheduled theory yet gets an honest empty field
    rather than an invented date."""
    school, client = _school_with_manager("OSK Starosta Bez Zajec")
    _enrollment(school, "a")

    response = client.get(PARTICIPANTS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["firstSession"] is None


def test_the_exam_report_lists_upcoming_internal_exams_only():
    school, client = _school_with_manager("OSK Starosta Egzaminy")
    enrollment = _enrollment(school, "a", "Egzaminowany")
    upcoming = timezone.now() + timedelta(days=4)
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=upcoming,
    )
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=upcoming,
    )
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.PASSED,
        scheduled_at=timezone.now() - timedelta(days=3),
    )

    response = client.get(EXAMS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert len(response.data["exams"]) == 1
    assert response.data["exams"][0]["category"] == "B"
    assert response.data["legalBasis"].startswith("art. 27 ust. 1 pkt 3")


def test_the_reports_name_their_layout_version_and_claim_no_compliance():
    school, client = _school_with_manager("OSK Starosta Wzor")

    response = client.get(PARTICIPANTS_URL.format(uuid=school.uuid))

    assert "układ roboczy" in response.data["reportVersion"]
    assert "zgodny" not in response.data["reportVersion"]


def test_a_school_outsider_gets_nothing():
    school, _ = _school_with_manager("OSK Starosta Obca")
    outsider = create_user("authority-outsider@example.com")
    client = authenticated_client(outsider)

    response = client.get(PARTICIPANTS_URL.format(uuid=school.uuid))

    assert response.status_code == 404


def test_the_completed_report_counts_the_deadline_from_the_closing_date():
    """Art. 27 ust. 1 pkt 4: 14 days from the end of training."""
    school, client = _school_with_manager("OSK Starosta Zakonczone")
    recent = _enrollment(school, "closed-recent", "Zamkniety")
    recent.closed_at = timezone.now() - timedelta(days=2)
    recent.closure_reason = CourseClosureReason.COMPLETED
    recent.save(update_fields=["closed_at", "closure_reason"])

    response = client.get(COMPLETED_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    entry = response.data["participants"][0]
    assert entry["fullName"].endswith("Zamkniety")
    assert entry["daysLeft"] == 12
    assert entry["isOverdue"] is False
    assert entry["closureReasonLabel"]
    assert response.data["reportingWindowDays"] == 14


def test_a_missed_deadline_stays_on_the_list_and_is_marked():
    """Hiding a missed obligation would be worse than missing it."""
    school, client = _school_with_manager("OSK Starosta Po Terminie")
    overdue = _enrollment(school, "closed-overdue", "Spozniony")
    overdue.closed_at = timezone.now() - timedelta(days=20)
    overdue.closure_reason = CourseClosureReason.INTERRUPTED
    overdue.save(update_fields=["closed_at", "closure_reason"])

    response = client.get(COMPLETED_URL.format(uuid=school.uuid))

    entry = response.data["participants"][0]
    assert entry["isOverdue"] is True
    assert entry["daysLeft"] < 0


def test_two_courses_closed_the_same_day_agree_on_the_verdict():
    """QA-WEB-079: the deadline is a day-granularity obligation, so two courses
    closed on the same calendar day must not disagree on whether it has passed
    just because one was closed a few minutes earlier than the other."""
    school, client = _school_with_manager("OSK Starosta Ten Sam Dzien")
    closed_early = _enrollment(school, "closed-early", "Wczesniejszy")
    closed_early.closed_at = timezone.now() - timedelta(days=14, minutes=1)
    closed_early.closure_reason = CourseClosureReason.COMPLETED
    closed_early.save(update_fields=["closed_at", "closure_reason"])
    closed_late = _enrollment(school, "closed-late", "Pozniejszy")
    closed_late.closed_at = timezone.now() - timedelta(days=14) + timedelta(minutes=1)
    closed_late.closure_reason = CourseClosureReason.COMPLETED
    closed_late.save(update_fields=["closed_at", "closure_reason"])

    response = client.get(COMPLETED_URL.format(uuid=school.uuid))

    entries = {row["fullName"]: row for row in response.data["participants"]}
    early_entry = entries["Wczesniejszy"]
    late_entry = entries["Pozniejszy"]

    # Both deadlines fall on the same calendar day as "now", one a minute
    # before it and one a minute after: the pre-fix code compared raw
    # instants and disagreed (`isOverdue` True for the earlier one, False for
    # the later one) even though `daysLeft` called it 0 for both.
    assert early_entry["daysLeft"] == 0
    assert late_entry["daysLeft"] == 0
    assert early_entry["isOverdue"] is False
    assert late_entry["isOverdue"] is False


def test_the_completed_report_ignores_open_courses_and_old_closures():
    school, client = _school_with_manager("OSK Starosta Zakres")
    _enrollment(school, "still-open", "Otwarty")
    stale = _enrollment(school, "closed-stale", "Dawny")
    stale.closed_at = timezone.now() - timedelta(days=60)
    stale.closure_reason = CourseClosureReason.COMPLETED
    stale.save(update_fields=["closed_at", "closure_reason"])

    response = client.get(COMPLETED_URL.format(uuid=school.uuid))

    assert response.data["participants"] == []


def test_the_annual_report_counts_what_the_school_ran_in_one_year():
    """Art. 27 sec. 1 pt 6: the report filed by 31 January."""
    school, client = _school_with_manager("OSK Raport Roczny")
    finished = _enrollment(school, "annual-done", "Ukonczony")
    finished.closed_at = timezone.now().replace(year=2026, month=6, day=1)
    finished.closure_reason = CourseClosureReason.COMPLETED
    finished.save(update_fields=["closed_at", "closure_reason"])
    _enrollment(school, "annual-open", "Trwajacy")

    response = client.get(ANNUAL_URL.format(uuid=school.uuid), {"rok": "2026"})

    assert response.status_code == 200
    assert response.data["year"] == 2026
    assert response.data["startedTotal"] == 2
    assert response.data["closedTotal"] == 1
    row = response.data["categories"][0]
    assert row["completedCount"] == 1
    assert row["interruptedCount"] == 0


def test_a_course_running_over_the_new_year_is_started_but_not_finished():
    """That is the truth about it; forcing a closed shape would falsify it."""
    school, client = _school_with_manager("OSK Raport Przelom")
    _enrollment(school, "annual-crossing", "Przelom")

    response = client.get(ANNUAL_URL.format(uuid=school.uuid), {"rok": "2026"})

    assert response.data["startedTotal"] == 1
    assert response.data["closedTotal"] == 0
