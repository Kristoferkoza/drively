"""The training register (§ 6), with realised hours and the closing date once training ends or
is interrupted (§ 17), derived from the enrollments: what it reports and who may read it.
"""

from datetime import date, timedelta
from decimal import Decimal

import pytest
from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.schools.models import (
    CandidateProfile,
    CandidateProfileStatus,
    CourseClosureReason,
    CourseEnrollmentStatus,
    CourseRequirementStatus,
    SchoolStaffDataScope,
    TheoryAttendance,
    TheoryAttendanceStatus,
    TheorySession,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.schools.services.course_closure import close_course_enrollment
from apps.schools.services.training_register import _pkk_number
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

REGISTER_URL = "/api/v1/schools/memberships/{uuid}/training-register/"


def _staff(school, slug, permissions, **extra):
    return create_membership(
        create_user(f"register-{slug}@example.com", **extra),
        school,
        permissions,
        categories=["B"],
    )


def _client(membership):
    return authenticated_client(membership.user)


def _enrollment(school, slug, *, started_at, instructor=None, **extra):
    enrollment = create_enrollment(
        user=create_user(
            f"register-student-{slug}@example.com",
            first_name="Anna",
            last_name=f"Kursantka {slug}",
            birth_date=date(2004, 5, 17),
        ),
        school=school,
        category="B",
        course_label="Standardowy",
        status=CourseEnrollmentStatus.ACTIVE,
        started_at=started_at,
        theory_done=12,
        practice_done=Decimal("8.50"),
        assigned_instructor=instructor,
        **extra,
    )
    profile = CandidateProfile.objects.create(
        user=enrollment.user,
        category=enrollment.category,
        pkk_number=f"PKK-{slug}",
        status=CandidateProfileStatus.AVAILABLE,
    )
    CourseRequirementStatus.objects.create(enrollment=enrollment, candidate_profile=profile)
    return enrollment


def test_the_register_carries_the_columns_the_regulation_asks_for():
    school = create_school("OSK Ewidencja")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    instructor = _staff(
        school,
        "instructor",
        INSTRUCTOR_WORK_PERMISSIONS,
        first_name="Jan",
        last_name="Instruktor",
    )
    instructor.instructor_record_number = "EWI-0001"
    instructor.save(update_fields=["instructor_record_number"])
    _enrollment(school, "a", started_at=date(2026, 3, 1), instructor=instructor)

    response = _client(manager).get(REGISTER_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    entry = response.data["entries"][0]
    assert entry["ordinal"] == 1
    assert entry["fullName"] == "Anna Kursantka a"
    assert entry["birthDate"] == "2004-05-17"
    assert entry["pkkNumber"] == "PKK-a"
    assert entry["category"] == "B"
    assert entry["startedAt"] == "2026-03-01"
    assert entry["instructorName"] == "Jan Instruktor"
    assert entry["instructorRecordNumber"] == "EWI-0001"
    assert entry["isClosed"] is False


def test_a_closed_course_reports_the_snapshot_not_the_live_counters():
    """§ 17: the register records what was realised by the closing date."""
    school = create_school("OSK Ewidencja Zamkniete")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(
        school,
        "b",
        started_at=date(2026, 2, 1),
        closed_at=timezone.now(),
        closure_reason=CourseClosureReason.INTERRUPTED,
        closed_theory_hours=20,
        closed_practice_hours=Decimal("14.00"),
        closed_ordinal=1,
    )
    # The counters keep moving after closing; the entry must not follow them.
    enrollment.theory_done = 30
    enrollment.practice_done = Decimal("30.00")
    enrollment.save(update_fields=["theory_done", "practice_done"])

    response = _client(manager).get(REGISTER_URL.format(uuid=school.uuid))

    entry = response.data["entries"][0]
    assert entry["isClosed"] is True
    assert entry["theoryHours"] == 20
    assert Decimal(entry["practiceHours"]) == Decimal("14.00")
    assert entry["closureReason"] == "INTERRUPTED"
    assert entry["closureReasonLabel"]
    assert response.data["summary"] == {
        "totalCount": 1,
        "closedCount": 1,
        "openCount": 0,
    }


def test_closing_freezes_the_ordinal_name_and_instructor_the_register_prints():
    """The register is the document the regulation asks for, so a
    closed entry may not keep following the account, the assignment or later
    insertions the way the live counters used to."""
    school = create_school("OSK Ewidencja Zamrozony Wpis")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    instructor = _staff(
        school,
        "instructor",
        INSTRUCTOR_WORK_PERMISSIONS,
        first_name="Jan",
        last_name="Instruktor",
    )
    instructor.instructor_record_number = "EWI-0001"
    instructor.save(update_fields=["instructor_record_number"])
    other_instructor = _staff(
        school,
        "instructor2",
        INSTRUCTOR_WORK_PERMISSIONS,
        first_name="Bogdan",
        last_name="Zastepca",
    )
    other_instructor.instructor_record_number = "EWI-0002"
    other_instructor.save(update_fields=["instructor_record_number"])
    enrollment = _enrollment(school, "frozen", started_at=date(2026, 3, 1), instructor=instructor)

    close_course_enrollment(
        enrollment, reason=CourseClosureReason.INTERRUPTED, closed_by=manager.user
    )

    entry = _client(manager).get(REGISTER_URL.format(uuid=school.uuid)).data["entries"][0]
    assert entry["ordinal"] == 1
    assert entry["fullName"] == "Anna Kursantka frozen"
    assert entry["instructorName"] == "Jan Instruktor"
    assert entry["instructorRecordNumber"] == "EWI-0001"

    # The account renames itself and, bypassing the guard entirely, the row
    # is repointed at a different instructor - neither may move a book that
    # is already written.
    enrollment.user.first_name = "Anna"
    enrollment.user.last_name = "Po Slubie"
    enrollment.user.save(update_fields=["first_name", "last_name"])
    enrollment.assigned_instructor = other_instructor
    enrollment.save(update_fields=["assigned_instructor"])

    entry = _client(manager).get(REGISTER_URL.format(uuid=school.uuid)).data["entries"][0]
    assert entry["ordinal"] == 1
    assert entry["fullName"] == "Anna Kursantka frozen"
    assert entry["instructorName"] == "Jan Instruktor"
    assert entry["instructorRecordNumber"] == "EWI-0001"


def test_a_course_added_later_with_an_earlier_start_never_repeats_a_printed_number():
    """`Lp. 1` printed today has to stay `Lp. 1` on a re-print, and a course
    that started earlier but is entered afterwards takes the next number, live
    and once closed."""
    school = create_school("OSK Ewidencja Numer Po Zamknieciu")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    closed = _enrollment(school, "closed-first", started_at=date(2026, 8, 17))

    close_course_enrollment(closed, reason=CourseClosureReason.INTERRUPTED, closed_by=manager.user)
    first_read = _client(manager).get(REGISTER_URL.format(uuid=school.uuid)).data["entries"]
    assert [e["ordinal"] for e in first_read] == [1]

    # Entered afterwards with an earlier start date - the kind of backdated
    # row a roster import produces (roster_import.py).
    backdated = _enrollment(school, "earlier-later", started_at=date(2026, 7, 1))

    second_read = _client(manager).get(REGISTER_URL.format(uuid=school.uuid)).data["entries"]
    assert [(e["enrollmentUuid"], e["ordinal"], e["isClosed"]) for e in second_read] == [
        (str(closed.uuid), 1, True),
        (str(backdated.uuid), 2, False),
    ]

    close_course_enrollment(
        backdated, reason=CourseClosureReason.INTERRUPTED, closed_by=manager.user
    )
    third_read = _client(manager).get(REGISTER_URL.format(uuid=school.uuid)).data["entries"]
    assert [(e["enrollmentUuid"], e["ordinal"]) for e in third_read] == [
        (str(closed.uuid), 1),
        (str(backdated.uuid), 2),
    ]


def test_the_database_refuses_a_number_already_given_in_the_same_year():
    school = create_school("OSK Ewidencja Unikalny Numer")
    frozen = {"closed_at": timezone.now(), "closure_reason": CourseClosureReason.INTERRUPTED}
    _enrollment(school, "first", started_at=date(2026, 2, 1), closed_ordinal=1, **frozen)
    # Another year's book starts its own count.
    _enrollment(school, "last-year", started_at=date(2025, 2, 1), closed_ordinal=1, **frozen)

    with pytest.raises(IntegrityError), transaction.atomic():
        _enrollment(school, "repeat", started_at=date(2026, 9, 1), closed_ordinal=1, **frozen)


def test_an_open_course_reports_the_attendance_register_not_the_dead_counter():
    """theory_done stopped being written when theory attendance shipped
    the attendance register, so a full attendance sheet must not print 0."""
    school = create_school("OSK Ewidencja Otwarty")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "h", started_at=date(2026, 3, 1))
    # The counter this bug used to read: never touched by the register flow.
    enrollment.theory_done = 0
    enrollment.save(update_fields=["theory_done"])
    starts_at = timezone.now()
    session = TheorySession.objects.create(
        school=school,
        topic="Znaki drogowe",
        location="Sala 1",
        starts_at=starts_at,
        ends_at=starts_at + timedelta(hours=2),
    )
    TheoryAttendance.objects.create(
        session=session,
        enrollment=enrollment,
        status=TheoryAttendanceStatus.PRESENT,
    )

    response = _client(manager).get(REGISTER_URL.format(uuid=school.uuid))

    entry = response.data["entries"][0]
    assert entry["isClosed"] is False
    assert entry["theoryHours"] == 2


def test_the_register_shows_the_combined_total_of_course_and_package_hours():
    """A driving-hour-balance lesson matched to an open
    enrollment now credits `practice_done` too, so the register must print
    the combined total, not just the hours booked against the course plan."""
    school = create_school("OSK Ewidencja Pakiet")
    manager = _staff(school, "manager-pakiet", MANAGER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "pakiet", started_at=date(2026, 3, 1))
    enrollment.practice_done = Decimal("40.00")  # 30h z planu + 10h z pakietu
    enrollment.save(update_fields=["practice_done"])

    response = _client(manager).get(REGISTER_URL.format(uuid=school.uuid))

    entry = response.data["entries"][0]
    assert Decimal(entry["practiceHours"]) == Decimal("40.00")


def test_the_ordinal_stays_the_same_when_a_single_year_is_selected():
    """A number that moved with a filter would be no number at all."""
    school = create_school("OSK Ewidencja Roczniki")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    _enrollment(school, "c", started_at=date(2025, 6, 1))
    _enrollment(school, "d", started_at=date(2026, 1, 5))
    _enrollment(school, "e", started_at=date(2026, 4, 5))

    full = _client(manager).get(REGISTER_URL.format(uuid=school.uuid))
    narrowed = _client(manager).get(REGISTER_URL.format(uuid=school.uuid), {"year": "2026"})

    assert [entry["ordinal"] for entry in full.data["entries"]] == [1, 1, 2]
    assert full.data["availableYears"] == [2026, 2025]
    assert narrowed.data["year"] == 2026
    assert [entry["ordinal"] for entry in narrowed.data["entries"]] == [1, 2]
    assert [entry["startedAt"] for entry in narrowed.data["entries"]] == [
        "2026-01-05",
        "2026-04-05",
    ]


def test_the_register_belongs_to_the_school_not_to_an_instructor():
    school = create_school("OSK Ewidencja Uprawnienia")
    instructor = _staff(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)

    response = _client(instructor).get(REGISTER_URL.format(uuid=school.uuid))

    assert response.status_code == 403


def test_the_register_never_reaches_across_schools():
    school = create_school("OSK Ewidencja Nasza")
    other = create_school("OSK Ewidencja Obca")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    _enrollment(school, "f", started_at=date(2026, 3, 1))
    _enrollment(other, "g", started_at=date(2026, 3, 2))

    response = _client(manager).get(REGISTER_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert [entry["fullName"] for entry in response.data["entries"]] == ["Anna Kursantka f"]


def test_an_entry_whose_profile_is_out_of_rls_scope_prints_a_blank_pkk_column():
    """A profile the reader may not see must not 500 the register.

    The RLS-secured descriptor answers `DoesNotExist`, not a missing attribute,
    for a closed or suspended course whose candidate profile fell out of scope.
    """

    class OutOfScopeRequirements:
        candidate_profile_id = 4321

        @property
        def candidate_profile(self):
            raise CandidateProfile.DoesNotExist

    class Enrollment:
        closed_at = None
        requirement_status = OutOfScopeRequirements()

    assert _pkk_number(Enrollment()) == ""


@pytest.mark.parametrize("scope", [SchoolStaffDataScope.BRANCHES, SchoolStaffDataScope.OWN])
def test_the_register_refuses_a_member_whose_reach_is_narrower_than_the_school(scope):
    """The register is one per centre (art. 27), so a per-branch view is
    a wrong document, not a smaller one; the refusal names that reason."""
    school = create_school("OSK Ewidencja Zakres")
    # `_staff` forwards its extras to the user, not to the membership, so the
    # narrowed reach is set here directly.
    narrowed = create_membership(
        create_user(f"register-{scope.lower()}@example.com"),
        school,
        MANAGER_WORK_PERMISSIONS,
        data_scope=scope,
    )

    response = _client(narrowed).get(REGISTER_URL.format(uuid=school.uuid))

    assert response.status_code == 403
    assert response.data["codes"] == "school_wide_scope_required"
