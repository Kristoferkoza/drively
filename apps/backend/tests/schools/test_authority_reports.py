"""The reports a school owes the starosta under art. 27 ust. 1: participants with the first
class date (pkt 1) and the annual course report (pkt 6); the product generates, the school
files. Pkt 3 and pkt 4 are repealed, and pkt 4 would disclose a graduate's PESEL.
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.common.day_bounds import get_local_day_bounds
from apps.schools.models import (
    CourseClosureReason,
    SchoolStaffDataScope,
    TheorySession,
)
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
    API as a contradiction, so built directly for the wrong state."""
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
    """The oldest session the school ever ran is not "the first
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


def _session(school, topic, starts_at):
    return TheorySession.objects.create(
        school=school,
        topic=topic,
        location="Sala 1",
        starts_at=starts_at,
        ends_at=starts_at + timedelta(hours=2),
    )


def test_the_participants_report_covers_one_intake_and_its_first_class():
    """Art. 27 ust. 1 pkt 1 names the participants of one course and its first class,
    not every active learner of the school beside the nearest class from today."""
    school, client = _school_with_manager("OSK Starosta Nabor")
    earlier = _enrollment(school, "earlier", "Wczesny")
    earlier.started_at = date(2026, 7, 1)
    earlier.save(update_fields=["started_at"])
    for slug, name in (("a", "Abacki"), ("b", "Babacki")):
        intake = _enrollment(school, slug, name)
        intake.started_at = date(2026, 9, 1)
        intake.save(update_fields=["started_at"])
    intake_day = get_local_day_bounds(date(2026, 9, 1))[0] + timedelta(hours=17)
    _session(school, "Zajęcia z lipca", intake_day - timedelta(days=60))
    _session(school, "Pierwsze zajęcia naboru", intake_day)
    _session(school, "Kolejne zajęcia naboru", intake_day + timedelta(days=7))

    response = client.get(PARTICIPANTS_URL.format(uuid=school.uuid), {"intakeFrom": "2026-09-01"})

    assert response.status_code == 200
    assert response.data["intakeFrom"] == "2026-09-01"
    assert response.data["participantCount"] == 2
    names = [row["fullName"] for row in response.data["participants"]]
    assert all("Wczesny" not in name for name in names)
    # The intake's first class, though it is already behind today.
    assert response.data["firstSession"]["topic"] == "Pierwsze zajęcia naboru"


def test_the_participants_report_leaves_out_a_later_intake_entered_ahead():
    """A course is entered with its future start, so October's intake is on file in September;
    the list and its count are the chosen days only, the end defaulting to the start."""
    school, client = _school_with_manager("OSK Starosta Kolejny Nabor")
    for slug, name, started_at in (
        ("a", "Abacki", date(2026, 9, 1)),
        ("b", "Babacki", date(2026, 9, 3)),
        ("later", "Pozny", date(2026, 10, 1)),
    ):
        enrollment = _enrollment(school, slug, name)
        enrollment.started_at = started_at
        enrollment.save(update_fields=["started_at"])
    url = PARTICIPANTS_URL.format(uuid=school.uuid)

    one_day = client.get(url, {"intakeFrom": "2026-09-01"})
    september = client.get(url, {"intakeFrom": "2026-09-01", "intakeTo": "2026-09-30"})

    assert one_day.data["intakeTo"] == "2026-09-01"
    assert one_day.data["participantCount"] == 1
    assert september.data["intakeTo"] == "2026-09-30"
    assert september.data["participantCount"] == 2
    names = [row["fullName"] for row in september.data["participants"]]
    assert len(names) == 2
    assert all("Pozny" not in name for name in names)


@pytest.mark.parametrize(
    "query",
    [{"intakeTo": "2026-09-30"}, {"intakeFrom": "2026-09-10", "intakeTo": "2026-09-01"}],
    ids=["end-without-start", "end-before-start"],
)
def test_the_participants_report_refuses_an_intake_end_it_cannot_place(query):
    school, client = _school_with_manager("OSK Starosta Zly Koniec")

    response = client.get(PARTICIPANTS_URL.format(uuid=school.uuid), query)

    assert response.status_code == 400


def test_the_participants_report_without_an_intake_says_so():
    school, client = _school_with_manager("OSK Starosta Bez Naboru")
    _enrollment(school, "a")

    response = client.get(PARTICIPANTS_URL.format(uuid=school.uuid))

    assert response.data["intakeFrom"] is None
    assert response.data["intakeTo"] is None
    assert response.data["participantCount"] == 1


def test_the_participants_report_refuses_a_date_it_cannot_read():
    school, client = _school_with_manager("OSK Starosta Zla Data")

    response = client.get(PARTICIPANTS_URL.format(uuid=school.uuid), {"intakeFrom": "1.09.2026"})

    assert response.status_code == 400
    assert "YYYY-MM-DD" in str(response.data)


def test_the_participants_report_refuses_a_date_past_its_range():
    school, client = _school_with_manager("OSK Starosta Daleka Data")

    response = client.get(PARTICIPANTS_URL.format(uuid=school.uuid), {"intakeFrom": "9999-12-31"})

    assert response.status_code == 400


def test_an_intake_never_reaches_another_school():
    school, client = _school_with_manager("OSK Starosta Swoja")
    other, _ = _school_with_manager("OSK Starosta Cudza")
    foreign = _enrollment(other, "foreign", "Obcy")
    foreign.started_at = date(2026, 9, 1)
    foreign.save(update_fields=["started_at"])
    _session(
        other,
        "Zajęcia cudzej szkoły",
        get_local_day_bounds(date(2026, 9, 2))[0] + timedelta(hours=17),
    )

    response = client.get(PARTICIPANTS_URL.format(uuid=school.uuid), {"intakeFrom": "2026-09-01"})

    assert response.data["participants"] == []
    assert response.data["participantCount"] == 0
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


def test_the_annual_report_names_its_deadline_as_a_full_date():
    """31 January of the following year, so a deadline already past does not read as one ahead."""
    school, client = _school_with_manager("OSK Raport Termin")

    response = client.get(ANNUAL_URL.format(uuid=school.uuid), {"year": "2025"})
    furthest = client.get(ANNUAL_URL.format(uuid=school.uuid), {"year": "99999"})

    assert response.data["deadline"] == "2026-01-31"
    assert furthest.status_code == 200
    assert furthest.data["deadline"] == "9999-01-31"


def test_the_annual_report_offers_the_running_year_with_its_own_courses():
    """The year due is the default, the running year a choice counting what it has so far, and
    another school's years stay out of the list."""
    school, client = _school_with_manager("OSK Raport Biezacy")
    this_year = timezone.localdate().year
    running = _enrollment(school, "running-year")
    running.started_at = date(this_year, 1, 2)
    running.save(update_fields=["started_at"])
    older = _enrollment(school, "older-year")
    older.started_at = date(2019, 3, 1)
    older.save(update_fields=["started_at"])
    elsewhere = _enrollment(create_school("OSK Raport Obcy"), "other-school")
    elsewhere.started_at = date(2011, 3, 1)
    elsewhere.save(update_fields=["started_at"])

    default = client.get(ANNUAL_URL.format(uuid=school.uuid))
    current = client.get(ANNUAL_URL.format(uuid=school.uuid), {"year": str(this_year)})

    assert default.data["year"] == this_year - 1
    assert default.data["availableYears"] == [this_year, this_year - 1, 2019]
    assert current.data["startedTotal"] == 1
    assert current.data["deadline"] == f"{this_year + 1}-01-31"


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
    """Both reports go to the authority for the whole centre, so a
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
