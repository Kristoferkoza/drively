"""L26-LEX-04, the reports a school owes the starosta.

Art. 27 ust. 1: the list of participants with the date of the first class
(pkt 1) and the annual report on the courses run (pkt 6). The product
generates the document; the school files it, the same decision as PKK.

Pkt 3 and pkt 4 reports (internal exam dates, completed participants' data)
were removed under QA-PRAWO-001: both provisions are repealed in the current
consolidated text, and pkt 4 additionally disclosed a graduate's PESEL, date
and place of birth and address to the starosta without a valid legal basis.
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseClosureReason,
    TheorySession,
)
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

PARTICIPANTS_URL = "/api/v1/schools/memberships/{uuid}/authority-reports/participants/"
ANNUAL_URL = "/api/v1/schools/memberships/{uuid}/authority-reports/annual/"


def _school_with_manager(name):
    school = create_school(name)
    user = create_user(f"authority-{school.pk}@example.com")
    create_membership(user, school, MANAGER_WORK_PERMISSIONS)
    client = authenticated_client(user)
    return school, client


def _narrowed_manager(school, scope):
    """A manager whose reach is narrower than the school: refused by the staff
    API as a contradiction (QA-26), so built directly for the wrong state."""
    return create_membership(
        create_user(f"report-{scope.lower()}@example.com"),
        school,
        MANAGER_WORK_PERMISSIONS,
        data_scope=scope,
    )


def _enrollment(school, slug, last_name="Kursant", status="ACTIVE"):
    return create_enrollment(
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


def test_the_annual_report_counts_what_the_school_ran_in_one_year():
    """Art. 27 sec. 1 pt 6: the report filed by 31 January."""
    school, client = _school_with_manager("OSK Raport Roczny")
    finished = _enrollment(school, "annual-done", "Ukonczony")
    finished.closed_at = timezone.now().replace(year=2026, month=6, day=1)
    finished.closure_reason = CourseClosureReason.COMPLETED
    finished.save(update_fields=["closed_at", "closure_reason"])
    _enrollment(school, "annual-open", "Trwajacy")

    response = client.get(ANNUAL_URL.format(uuid=school.uuid), {"year": "2026"})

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

    response = client.get(ANNUAL_URL.format(uuid=school.uuid), {"year": "2026"})

    assert response.data["startedTotal"] == 1
    assert response.data["closedTotal"] == 0


@pytest.mark.parametrize("scope", [SchoolStaffDataScope.BRANCHES, SchoolStaffDataScope.OWN])
@pytest.mark.parametrize("url", [PARTICIPANTS_URL, ANNUAL_URL])
def test_the_reports_refuse_a_member_whose_reach_is_narrower_than_the_school(scope, url):
    """QA-29: both reports go to the authority for the whole centre, so a
    member scoped to branches or to own rows is refused with the reason named."""
    school = create_school("OSK Zgłoszenia Zakres")
    narrowed = _narrowed_manager(school, scope)

    response = authenticated_client(narrowed.user).get(url.format(uuid=school.uuid))

    assert response.status_code == 403
    assert response.data["codes"] == "school_wide_scope_required"


@pytest.mark.parametrize(
    ("scope", "allowed"),
    [
        (SchoolStaffDataScope.SCHOOL, True),
        (SchoolStaffDataScope.BRANCHES, False),
        (SchoolStaffDataScope.OWN, False),
    ],
)
def test_the_panel_flag_and_the_report_gate_give_the_same_answer(scope, allowed):
    """The tabs read this flag, so it has to be the gate's own answer, not a copy of it."""
    school = create_school("OSK Zgłoszenia Flaga")
    member = _narrowed_manager(school, scope)
    client = authenticated_client(member.user)

    details = client.get(f"/api/v1/schools/memberships/{school.uuid}/")
    report = client.get(PARTICIPANTS_URL.format(uuid=school.uuid))

    assert details.data["canOpenSchoolWideDocuments"] is allowed
    assert (report.status_code == 200) is allowed
