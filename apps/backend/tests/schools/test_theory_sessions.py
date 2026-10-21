"""Group theory classes and attendance: a class with a date, a place and hours,
and a sheet that says who was there.
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    Branch,
    CourseRequirementStatus,
    SchoolStaffDataScope,
    SchoolStaffMembershipStatus,
    TheoryAttendance,
    TheoryAttendanceStatus,
    TheorySession,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.schools.services.completion_certificates import evaluate_completion_eligibility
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


def _session(school, *, instructor=None, topic="Znaki drogowe", starts_in=timedelta(days=-1)):
    # Past by default: attendance can be marked only once a class has started.
    starts_at = timezone.now() + starts_in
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
    """The write resolved the submitted ids by school alone, so a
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
    """The save removes only from the list it writes: an active learner's record filed in another
    branch is shown read-only and survives the save.
    """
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
    """BRANCHES reaches its branches' rows or its own, so a lecturer named on a class
    filed in a branch they do not reach can still open its sheet.
    """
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


@pytest.mark.parametrize(
    ("data_scope", "reached_branches", "expected_topics"),
    [
        (SchoolStaffDataScope.SCHOOL, False, {"Moje", "Wschód", "Zachód", "Bez oddziału"}),
        (SchoolStaffDataScope.BRANCHES, True, {"Moje", "Wschód"}),
        (SchoolStaffDataScope.BRANCHES, False, {"Moje"}),
        (SchoolStaffDataScope.OWN, False, {"Moje"}),
    ],
    ids=["school", "branches", "branches-without-any", "own"],
)
def test_the_class_list_follows_each_rung_of_the_scope_ladder(
    data_scope, reached_branches, expected_topics
):
    school = create_school("OSK Teoria Drabina")
    home = Branch.objects.create(school=school, name="Wschód")
    other = Branch.objects.create(school=school, name="Zachód")
    lecturer = _staff(school, "drabina", INSTRUCTOR_WORK_PERMISSIONS, data_scope=data_scope)
    if reached_branches:
        lecturer.branches.set([home])
    colleague = _staff(school, "drabina-kolega", INSTRUCTOR_WORK_PERMISSIONS)
    for topic, instructor, branch in (
        ("Moje", lecturer, other),
        ("Wschód", colleague, home),
        ("Zachód", colleague, other),
        ("Bez oddziału", colleague, None),
    ):
        session = _session(school, instructor=instructor, topic=topic)
        session.branch = branch
        session.save(update_fields=["branch"])

    response = _client(lecturer).get(SESSIONS_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert {item["topic"] for item in response.data["items"]} == expected_topics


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
    """An empty narrowed list is not an empty school,
    so the panel can choose the right empty state.
    """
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


def test_the_list_tells_a_class_to_come_from_one_open_for_its_attendance():
    school = create_school("OSK Teoria Termin")
    manager = _staff(school, "manager", MANAGER_WORK_PERMISSIONS)
    _session(school, topic="Odbyte")
    _session(school, topic="Przyszłe", starts_in=timedelta(days=2))

    response = _client(manager).get(SESSIONS_URL.format(uuid=school.uuid))

    open_by_topic = {item["topic"]: item["attendanceOpen"] for item in response.data["items"]}
    assert open_by_topic == {"Odbyte": True, "Przyszłe": False}


def test_the_list_stays_ordered_newest_class_first_once_attendance_is_annotated():
    """The two `Count(..., distinct=True)` annotations make Django drop `Meta.ordering`, so the
    selector orders explicitly; classes are inserted scrambled, as PostgreSQL keeps no insert order.
    """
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
    """The field the panel never sent. Naming the instructor at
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


def _attend(school, student, classes, present=None):
    """``classes`` two-hour classes, the first ``present`` of them attended."""
    present = classes if present is None else present
    for index in range(classes):
        TheoryAttendance.objects.create(
            session=_session(school, topic=f"Zajęcia {index}"),
            enrollment=student,
            status=(
                TheoryAttendanceStatus.PRESENT if index < present else TheoryAttendanceStatus.ABSENT
            ),
        )


def _attendance_item(manager, school, student):
    response = _client(manager).get(
        f"/api/v1/schools/memberships/{school.uuid}/students/{student.uuid}/readiness/"
    )
    assert response.status_code == 200
    return next(entry for entry in response.data["items"] if entry["key"] == "theoryAttendance")


def test_one_attended_class_does_not_complete_theory_attendance():
    """One class of one is 100% of the classes held but 2 of the 30 planned hours,
    and the item prints the certificate's percent."""
    school = create_school("OSK Teoria Jedne Zajecia")
    manager = _staff(school, "one-class-manager", MANAGER_WORK_PERMISSIONS)
    student = _enrollment(school, "one-class")
    _attend(school, student, classes=1)

    item = _attendance_item(manager, school, student)
    certificate = evaluate_completion_eligibility(student)["snapshot"]

    assert item["status"] == "MISSING"
    assert "1 z 1 zajęć, 2 z 30 godz. planu" in item["description"]
    assert f"({certificate['theoryAttendancePercent']}%)" in item["description"]


def test_theory_attendance_completes_at_80_percent_of_the_planned_hours():
    school = create_school("OSK Teoria Osiemdziesiat")
    manager = _staff(school, "eighty-manager", MANAGER_WORK_PERMISSIONS)
    student = _enrollment(school, "eighty")
    _attend(school, student, classes=13, present=12)

    item = _attendance_item(manager, school, student)

    assert item["status"] == "COMPLETED"
    assert "12 z 13 zajęć, 24 z 30 godz. planu (80%)" in item["description"]


def test_attendance_for_a_class_that_has_not_started_is_refused():
    school = create_school("OSK Teoria Przyszle Zajecia")
    manager = _staff(school, "future-manager", MANAGER_WORK_PERMISSIONS)
    session = _session(school, starts_in=timedelta(days=1))
    student = _enrollment(school, "future")

    response = _client(manager).put(
        SESSION_URL.format(uuid=school.uuid, session=session.uuid),
        {"entries": [{"enrollmentUuid": str(student.uuid), "status": "PRESENT", "note": ""}]},
        format="json",
    )

    assert response.status_code == 400
    assert "session_not_started" in str(response.data["codes"])
    assert "po rozpoczęciu zajęć" in str(response.data["detail"])
    assert not TheoryAttendance.objects.exists()


def test_attendance_can_be_marked_once_the_class_has_started():
    school = create_school("OSK Teoria Trwajace Zajecia")
    manager = _staff(school, "started-manager", MANAGER_WORK_PERMISSIONS)
    session = _session(school, starts_in=-timedelta(minutes=10))
    student = _enrollment(school, "started")

    response = _client(manager).put(
        SESSION_URL.format(uuid=school.uuid, session=session.uuid),
        {"entries": [{"enrollmentUuid": str(student.uuid), "status": "PRESENT", "note": ""}]},
        format="json",
    )

    assert response.status_code == 200
    assert TheoryAttendance.objects.filter(session=session, enrollment=student).exists()


def test_a_course_without_recorded_classes_reports_no_data_not_not_required():
    """No recorded classes is a missing observation with its own status,
    not NOT_REQUIRED, which an inapplicable item uses.
    """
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
    """The sheet is a named exception to the data scope (``docs/development/permissions.md``),
    while the same person's student list stays narrowed.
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
