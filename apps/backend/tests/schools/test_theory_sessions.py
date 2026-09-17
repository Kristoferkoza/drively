"""L26-TEO-01, group theory classes and attendance.

The school side of theory used to be a number somebody typed into
``theory_done``. These tests pin the record that replaces it: a class with a
date, a place and hours, and an attendance sheet that says who was there.
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    Branch,
    CourseRequirementStatus,
    SchoolStaffMembershipStatus,
    TheoryAttendance,
    TheoryAttendanceStatus,
    TheorySession,
)
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

SESSIONS_URL = "/api/v1/schools/memberships/{uuid}/theory-sessions/"
SESSION_URL = "/api/v1/schools/memberships/{uuid}/theory-sessions/{session}/"
INSTRUCTOR_OPTIONS_URL = "/api/v1/schools/memberships/{uuid}/theory-sessions/instructors/"
STUDENTS_URL = "/api/v1/schools/memberships/{uuid}/students/"


def _staff(school, slug, permissions, **extra_fields):
    return create_membership(
        create_user(f"theory-{slug}@example.com", first_name="Imie", last_name=slug),
        school,
        permissions,
        categories=["B"],
        **extra_fields,
    )


def _enrollment(school, slug, last_name="Kursant", *, instructor=None):
    return create_enrollment(
        user=create_user(f"theory-student-{slug}@example.com", last_name=last_name),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        assigned_instructor=instructor,
    )


def _client(membership):
    return authenticated_client(membership.user)


def _session(school, *, instructor=None, topic="Znaki drogowe"):
    starts_at = timezone.now() + timedelta(days=1)
    return TheorySession.objects.create(
        school=school,
        topic=topic,
        location="Sala 2, ul. Prosta 5",
        starts_at=starts_at,
        ends_at=starts_at + timedelta(hours=2),
        instructor=instructor,
    )


def _create_payload(**overrides):
    starts_at = timezone.now() + timedelta(days=2)
    return {
        "topic": "Pierwsza pomoc",
        "location": "Sala 1, ul. Prosta 5",
        "startsAt": starts_at.isoformat(),
        "endsAt": (starts_at + timedelta(hours=3)).isoformat(),
        "notes": "",
        **overrides,
    }


def test_the_office_schedules_a_class_with_its_place_and_hours():
    school = create_school("OSK Teoria")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)

    response = _client(manager).post(
        SESSIONS_URL.format(uuid=school.uuid), _create_payload(), format="json"
    )

    assert response.status_code == 201
    assert response.data["topic"] == "Pierwsza pomoc"
    assert response.data["location"] == "Sala 1, ul. Prosta 5"
    assert TheorySession.objects.filter(school=school).count() == 1


def test_a_class_cannot_end_before_it_starts():
    school = create_school("OSK Teoria Czas")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    starts_at = timezone.now() + timedelta(days=2)

    response = _client(manager).post(
        SESSIONS_URL.format(uuid=school.uuid),
        _create_payload(
            startsAt=starts_at.isoformat(),
            endsAt=(starts_at - timedelta(hours=1)).isoformat(),
        ),
        format="json",
    )

    assert response.status_code == 400
    assert not TheorySession.objects.exists()


def test_marking_attendance_records_present_and_absent():
    school = create_school("OSK Obecnosci")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    session = _session(school)
    present = _enrollment(school, "a", "Obecny")
    absent = _enrollment(school, "b", "Nieobecny")

    response = _client(manager).put(
        SESSION_URL.format(uuid=school.uuid, session=session.uuid),
        {
            "entries": [
                {"enrollmentUuid": str(present.uuid), "status": "PRESENT", "note": ""},
                {"enrollmentUuid": str(absent.uuid), "status": "ABSENT", "note": "Choroba"},
            ]
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["session"]["presentCount"] == 1
    assert response.data["session"]["markedCount"] == 2
    assert TheoryAttendance.objects.get(enrollment=absent).note == "Choroba"


def test_the_sheet_refuses_a_learner_of_another_branch():
    """QA-43: the write resolved the submitted ids by school alone, so a
    lecturer could mark a learner the candidate list never offered them. The
    sheet saves what the sheet offered."""
    school = create_school("OSK Obecnosci Oddzialy")
    home = Branch.objects.create(school=school, name="Wschód")
    other = Branch.objects.create(school=school, name="Zachód")
    manager = _staff(school, "manager-oddzial", MANAGER_WORK_PERMISSIONS)
    session = _session(school)
    session.branch = home
    session.save(update_fields=["branch"])
    outsider = _enrollment(school, "obcy-oddzial")
    outsider.branch = other
    outsider.save(update_fields=["branch"])

    response = _client(manager).put(
        SESSION_URL.format(uuid=school.uuid, session=session.uuid),
        {"entries": [{"enrollmentUuid": str(outsider.uuid), "status": "PRESENT", "note": ""}]},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"]["entries"] == "entries_not_on_roster"
    assert not TheoryAttendance.objects.filter(enrollment=outsider).exists()


def test_the_sheet_refuses_a_learner_whose_course_is_closed():
    school = create_school("OSK Obecnosci Wycofany")
    manager = _staff(school, "manager-wycofany", MANAGER_WORK_PERMISSIONS)
    session = _session(school)
    withdrawn = _enrollment(school, "wycofany")
    withdrawn.status = "INACTIVE"
    withdrawn.save(update_fields=["status"])

    response = _client(manager).put(
        SESSION_URL.format(uuid=school.uuid, session=session.uuid),
        {"entries": [{"enrollmentUuid": str(withdrawn.uuid), "status": "PRESENT", "note": ""}]},
        format="json",
    )

    assert response.status_code == 400
    assert not TheoryAttendance.objects.filter(enrollment=withdrawn).exists()


def test_an_unknown_enrollment_is_refused_rather_than_dropped():
    """It used to be skipped: the call answered 200 and the sheet came back
    without the name the caller believed they had saved."""
    school = create_school("OSK Obecnosci Nieznany")
    manager = _staff(school, "manager-nieznany", MANAGER_WORK_PERMISSIONS)
    session = _session(school)
    present = _enrollment(school, "obecny-znany")

    saved = _client(manager).put(
        SESSION_URL.format(uuid=school.uuid, session=session.uuid),
        {"entries": [{"enrollmentUuid": str(present.uuid), "status": "PRESENT", "note": "Byla"}]},
        format="json",
    )
    assert saved.status_code == 200

    response = _client(manager).put(
        SESSION_URL.format(uuid=school.uuid, session=session.uuid),
        {
            "entries": [
                {"enrollmentUuid": str(present.uuid), "status": "ABSENT", "note": "Zmiana"},
                {
                    "enrollmentUuid": "00000000-0000-4000-8000-000000000999",
                    "status": "PRESENT",
                    "note": "",
                },
            ]
        },
        format="json",
    )

    assert response.status_code == 400
    # None of the payload lands, not even its valid half: a sheet half saved is
    # worse than one refused, because the lecturer cannot see which half took.
    record = TheoryAttendance.objects.get(session=session, enrollment=present)
    assert record.status == TheoryAttendanceStatus.PRESENT
    assert record.note == "Byla"
    assert TheoryAttendance.objects.filter(session=session).count() == 1


def test_saving_keeps_a_record_of_a_learner_the_sheet_never_offered():
    """The removal half of the save is bounded to the same list as the write
    half. A record of an active learner filed in another branch is not on the
    sheet, so the panel shows it read-only and promises the save leaves it
    alone; before QA-43 the next save deleted it."""
    school = create_school("OSK Obecnosci Zachowane")
    home = Branch.objects.create(school=school, name="Wschód")
    other = Branch.objects.create(school=school, name="Zachód")
    manager = _staff(school, "manager-zachowane", MANAGER_WORK_PERMISSIONS)
    session = _session(school)
    session.branch = home
    session.save(update_fields=["branch"])
    on_sheet = _enrollment(school, "na-liscie")
    on_sheet.branch = home
    on_sheet.save(update_fields=["branch"])
    off_sheet = _enrollment(school, "poza-lista")
    off_sheet.branch = other
    off_sheet.save(update_fields=["branch"])
    kept = TheoryAttendance.objects.create(
        session=session,
        enrollment=off_sheet,
        status=TheoryAttendanceStatus.PRESENT,
        marked_by=manager.user,
    )

    response = _client(manager).put(
        SESSION_URL.format(uuid=school.uuid, session=session.uuid),
        {"entries": [{"enrollmentUuid": str(on_sheet.uuid), "status": "PRESENT", "note": ""}]},
        format="json",
    )

    assert response.status_code == 200
    assert TheoryAttendance.objects.filter(pk=kept.pk).exists()


def test_saving_the_sheet_again_replaces_it():
    """The saved list is the list the school sees: an enrollment dropped from
    the payload loses its record instead of lingering."""
    school = create_school("OSK Obecnosci Ponownie")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    session = _session(school)
    first = _enrollment(school, "a")
    second = _enrollment(school, "b")
    client = _client(manager)
    url = SESSION_URL.format(uuid=school.uuid, session=session.uuid)

    client.put(
        url,
        {
            "entries": [
                {"enrollmentUuid": str(first.uuid), "status": "PRESENT"},
                {"enrollmentUuid": str(second.uuid), "status": "PRESENT"},
            ]
        },
        format="json",
    )
    response = client.put(
        url,
        {"entries": [{"enrollmentUuid": str(first.uuid), "status": "EXCUSED"}]},
        format="json",
    )

    assert response.status_code == 200
    assert TheoryAttendance.objects.filter(session=session).count() == 1
    assert TheoryAttendance.objects.get(session=session).status == TheoryAttendanceStatus.EXCUSED


def test_the_instructor_who_holds_the_class_marks_it():
    school = create_school("OSK Teoria Instruktor")
    instructor = _staff(school, "inst", INSTRUCTOR_WORK_PERMISSIONS)
    session = _session(school, instructor=instructor)
    student = _enrollment(school, "a")

    response = _client(instructor).put(
        SESSION_URL.format(uuid=school.uuid, session=session.uuid),
        {"entries": [{"enrollmentUuid": str(student.uuid), "status": "PRESENT"}]},
        format="json",
    )

    assert response.status_code == 200
    assert TheoryAttendance.objects.filter(session=session).count() == 1


def test_a_branch_scoped_instructor_marks_the_class_they_teach_elsewhere():
    """QA-42: a class takes its branch from the office that plans it, and a
    school-wide planner may name any instructor of the school, so a lecturer is
    routinely named on a class filed in a branch they do not reach. The scope
    ladder says BRANCHES reaches its branches' rows *or* its own, and before
    this only the first half was implemented: the lecturer met a 404 on the
    sheet of the class they were about to hold."""
    school = create_school("OSK Teoria Oddzialy")
    home = Branch.objects.create(school=school, name="Wschód")
    other = Branch.objects.create(school=school, name="Zachód")
    lecturer = _staff(
        school,
        "wykladowca-oddzial",
        INSTRUCTOR_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    lecturer.branches.set([home])
    session = _session(school, instructor=lecturer)
    session.branch = other
    session.save(update_fields=["branch"])
    enrollment = _enrollment(school, "oddzial-b")
    enrollment.branch = other
    enrollment.save(update_fields=["branch"])

    detail = _client(lecturer).get(SESSION_URL.format(uuid=school.uuid, session=session.uuid))
    assert detail.status_code == 200

    marked = _client(lecturer).put(
        SESSION_URL.format(uuid=school.uuid, session=session.uuid),
        {"entries": [{"enrollmentUuid": str(enrollment.uuid), "status": "PRESENT", "note": ""}]},
        format="json",
    )
    assert marked.status_code == 200
    assert TheoryAttendance.objects.filter(
        session=session, enrollment=enrollment, status=TheoryAttendanceStatus.PRESENT
    ).exists()


def test_a_branch_scoped_member_still_misses_a_class_of_another_branch():
    """The other half of the ladder is untouched: reaching a class one is not
    named on still needs the branch."""
    school = create_school("OSK Teoria Cudzy Oddzial")
    home = Branch.objects.create(school=school, name="Wschód")
    other = Branch.objects.create(school=school, name="Zachód")
    office = _staff(
        school,
        "biuro-oddzial",
        MANAGER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    office.branches.set([home])
    colleague = _staff(school, "wykladowca-cudzy", INSTRUCTOR_WORK_PERMISSIONS)
    session = _session(school, instructor=colleague)
    session.branch = other
    session.save(update_fields=["branch"])

    response = _client(office).get(SESSION_URL.format(uuid=school.uuid, session=session.uuid))

    assert response.status_code == 404


def test_an_instructor_does_not_mark_someone_elses_class():
    school = create_school("OSK Teoria Cudza")
    holder = _staff(school, "holder", INSTRUCTOR_WORK_PERMISSIONS)
    other = _staff(school, "other", INSTRUCTOR_WORK_PERMISSIONS)
    session = _session(school, instructor=holder)
    student = _enrollment(school, "a")

    response = _client(other).put(
        SESSION_URL.format(uuid=school.uuid, session=session.uuid),
        {"entries": [{"enrollmentUuid": str(student.uuid), "status": "PRESENT"}]},
        format="json",
    )

    # The scope hides a class taught by someone else entirely.
    assert response.status_code == 404
    assert not TheoryAttendance.objects.exists()


def test_an_instructor_sees_only_the_classes_they_teach():
    school = create_school("OSK Teoria Scope")
    instructor = _staff(school, "inst", INSTRUCTOR_WORK_PERMISSIONS)
    _session(school, instructor=instructor, topic="Moje zajęcia")
    _session(school, topic="Cudze zajęcia")

    response = _client(instructor).get(SESSIONS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["topic"] == "Moje zajęcia"
    assert response.data["scopedToOwnSessions"] is True


def test_an_instructor_with_no_classes_assigned_gets_a_scoped_empty_flag():
    """QA-WEB-055: an empty *narrowed* list is not the same statement as an
    empty school. The panel needs the distinction to pick the right empty
    state instead of inviting the instructor to plan a class only the office
    may schedule."""
    school = create_school("OSK Teoria Scope Pusta")
    instructor = _staff(school, "inst", INSTRUCTOR_WORK_PERMISSIONS)
    for index in range(5):
        _session(school, topic=f"Zajęcia {index}")

    response = _client(instructor).get(SESSIONS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["totalCount"] == 0
    assert response.data["scopedToOwnSessions"] is True


def test_the_office_sees_every_class_and_its_turnout():
    school = create_school("OSK Teoria Biuro")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    session = _session(school)
    TheoryAttendance.objects.create(
        session=session,
        enrollment=_enrollment(school, "a"),
        status=TheoryAttendanceStatus.PRESENT,
    )

    response = _client(manager).get(SESSIONS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["presentCount"] == 1
    assert response.data["scopedToOwnSessions"] is False


def test_the_list_stays_ordered_newest_class_first_once_attendance_is_annotated():
    """QA-WEB-056: `with_attendance_counts` annotates two `Count(..., distinct=True)`
    aggregates onto the queryset the list endpoint slices for pagination. Django
    drops the model's declared `Meta.ordering = ("-starts_at", "-id")` once that
    annotation is applied, unless the selector states its own explicit
    `order_by`. Insert the classes in an order scrambled relative to their dates
    and assert the exact returned order: Postgres never falls back to insertion
    order the way SQLite's heap scan sometimes appears to."""
    school = create_school("OSK Teoria Porzadek")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    offsets = [10, 60, 1, 45, 5]
    sessions = []
    for offset in offsets:
        starts_at = timezone.now() + timedelta(days=offset)
        sessions.append(
            TheorySession.objects.create(
                school=school,
                topic=f"Zajęcia +{offset}",
                location="Sala 2, ul. Prosta 5",
                starts_at=starts_at,
                ends_at=starts_at + timedelta(hours=2),
            )
        )
    # Annotate a real join on one class, the trigger that drops the ordering.
    TheoryAttendance.objects.create(
        session=sessions[0],
        enrollment=_enrollment(school, "order"),
        status=TheoryAttendanceStatus.PRESENT,
    )

    response = _client(manager).get(SESSIONS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    expected_topics = [f"Zajęcia +{offset}" for offset in sorted(offsets, reverse=True)]
    assert [item["topic"] for item in response.data["items"]] == expected_topics


def test_a_school_outsider_reaches_nothing():
    school = create_school("OSK Teoria Obca")
    session = _session(school)
    outsider = create_user("theory-outsider@example.com")
    client = authenticated_client(outsider)

    listing = client.get(SESSIONS_URL.format(uuid=school.uuid))
    detail = client.get(SESSION_URL.format(uuid=school.uuid, session=session.uuid))

    assert listing.status_code == 404
    assert detail.status_code == 404


def test_the_office_names_who_will_teach_the_class():
    """QA-WEB-054: the field the panel never sent. Naming the instructor at
    creation is what puts the class on that instructor's own scoped view."""
    school = create_school("OSK Teoria Prowadzacy")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    lecturer = _staff(school, "lect", INSTRUCTOR_WORK_PERMISSIONS)

    response = _client(manager).post(
        SESSIONS_URL.format(uuid=school.uuid),
        _create_payload(instructorUuid=str(lecturer.user.uuid)),
        format="json",
    )

    assert response.status_code == 201
    assert response.data["instructor"]["uuid"] == str(lecturer.user.uuid)

    scoped = _client(lecturer).get(SESSIONS_URL.format(uuid=school.uuid))
    assert scoped.data["totalCount"] == 1


def test_a_lapsed_membership_cannot_be_pinned_as_the_instructor():
    """Write side must agree with the picker: a membership the options list
    would never offer cannot be named through a raw request either."""
    school = create_school("OSK Teoria Odwolany Zapis")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    gone = _staff(
        school,
        "gone-writer",
        INSTRUCTOR_WORK_PERMISSIONS,
        status=SchoolStaffMembershipStatus.REVOKED,
    )

    response = _client(manager).post(
        SESSIONS_URL.format(uuid=school.uuid),
        _create_payload(instructorUuid=str(gone.user.uuid)),
        format="json",
    )

    assert response.status_code == 404
    assert not TheorySession.objects.filter(school=school).exists()


def test_the_office_sees_every_active_staff_member_as_a_possible_instructor():
    school = create_school("OSK Teoria Opcje")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    lecturer = _staff(school, "lect", INSTRUCTOR_WORK_PERMISSIONS)

    response = _client(manager).get(INSTRUCTOR_OPTIONS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    uuids = {item["uuid"] for item in response.data}
    assert uuids == {str(manager.user.uuid), str(lecturer.user.uuid)}


def test_instructor_options_exclude_a_membership_that_has_lapsed():
    school = create_school("OSK Teoria Odwolany")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    _staff(
        school,
        "gone",
        INSTRUCTOR_WORK_PERMISSIONS,
        status=SchoolStaffMembershipStatus.REVOKED,
    )

    response = _client(manager).get(INSTRUCTOR_OPTIONS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert [item["uuid"] for item in response.data] == [str(manager.user.uuid)]


def test_a_role_that_cannot_plan_classes_cannot_list_instructor_options():
    school = create_school("OSK Teoria Brak Uprawnien")
    instructor = _staff(school, "inst", INSTRUCTOR_WORK_PERMISSIONS)

    response = _client(instructor).get(INSTRUCTOR_OPTIONS_URL.format(uuid=school.uuid))

    assert response.status_code == 403


def test_attendance_feeds_the_course_readiness_checklist():
    """L26-TEO-01 slice 2/2: the checklist reports what the register says. It
    does not grade the course, the statutory gate lives with the certificate."""
    school = create_school("OSK Teoria Gotowosc")
    manager = _staff(school, "readiness-manager", MANAGER_WORK_PERMISSIONS)
    student = _enrollment(school, "readiness")
    for index in range(5):
        session = _session(school, topic=f"Zajęcia {index}")
        TheoryAttendance.objects.create(
            session=session,
            enrollment=student,
            status=(TheoryAttendanceStatus.PRESENT if index < 4 else TheoryAttendanceStatus.ABSENT),
        )

    response = _client(manager).get(
        f"/api/v1/schools/memberships/{school.uuid}/students/{student.uuid}/readiness/"
    )

    assert response.status_code == 200
    item = next(entry for entry in response.data["items"] if entry["key"] == "theoryAttendance")
    assert item["status"] == "COMPLETED"
    assert "4 z 5" in item["description"]
    assert "80%" in item["description"]


def test_a_course_without_recorded_classes_reports_no_data_not_not_required():
    """QA-DESIGN-042: no recorded classes is a missing observation, a different
    claim from "attendance does not apply here", so it gets its own status
    instead of the NOT_REQUIRED a genuinely inapplicable item still uses
    (the internal exam, for a school that does not hold one)."""
    school = create_school("OSK Teoria Bez Zajec")
    manager = _staff(school, "empty-manager", MANAGER_WORK_PERMISSIONS)
    student = _enrollment(school, "empty")
    CourseRequirementStatus.objects.create(enrollment=student, internal_exam_required=False)

    response = _client(manager).get(
        f"/api/v1/schools/memberships/{school.uuid}/students/{student.uuid}/readiness/"
    )

    theory_attendance = next(
        entry for entry in response.data["items"] if entry["key"] == "theoryAttendance"
    )
    assert theory_attendance["status"] == "NO_DATA"
    assert theory_attendance["required"] is False

    internal_theory_exam = next(
        entry for entry in response.data["items"] if entry["key"] == "internalTheoryExam"
    )
    assert internal_theory_exam["status"] == "NOT_REQUIRED"


def test_the_attendance_sheet_lists_every_active_student_to_an_own_scoped_lecturer():
    """QA-27: the sheet is a named exception to the data scope, see
    ``docs/development/permissions.md``. The student list of the same
    person stays narrowed, which is the contrast this test pins: whoever
    narrows the candidates by the filler's scope turns the second half red.
    """
    school = create_school("OSK Wyjatek Zakresu")
    lecturer = _staff(
        school, "wykladowca", INSTRUCTOR_WORK_PERMISSIONS, data_scope=SchoolStaffDataScope.OWN
    )
    colleague = _staff(school, "kolega", INSTRUCTOR_WORK_PERMISSIONS)
    colleagues_student = _enrollment(school, "cudzy", "Cudzy", instructor=colleague)
    unassigned_student = _enrollment(school, "wolny", "Nieprzypisany")
    session = _session(school, instructor=lecturer)
    client = _client(lecturer)

    students = client.get(STUDENTS_URL.format(uuid=school.uuid))

    assert students.status_code == 200
    assert str(colleagues_student.uuid) not in {item["uuid"] for item in students.data["items"]}

    detail = client.get(SESSION_URL.format(uuid=school.uuid, session=session.uuid))

    assert detail.status_code == 200
    assert detail.data["canManage"] is True
    assert {candidate["enrollmentUuid"] for candidate in detail.data["candidates"]} == {
        str(colleagues_student.uuid),
        str(unassigned_student.uuid),
    }
