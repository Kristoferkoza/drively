"""Closing a course as completed or interrupted: § 17 needs a register entry and art. 27
ust. 1 pkt 4 a report within 14 days, both counted from that moment.
"""

import re
from datetime import date, timedelta
from decimal import Decimal

import pytest
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.schools.models import (
    CourseClosureReason,
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CourseRequirementStatus,
    DrivingLessonStatus,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
    OWNER_WORK_PERMISSIONS,
)
from apps.schools.services.course_closure import close_course_enrollment
from apps.users.services.anonymization import anonymize_user
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_lesson_fixture,
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    create_weekly_availability,
    get_category,
    get_next_available_lesson_start,
    get_past_lesson_start,
)

pytestmark = pytest.mark.django_db

CLOSURE_URL = "/api/v1/schools/memberships/{uuid}/students/{enrollment}/closure/"
LESSONS_URL = "/api/v1/schools/memberships/{uuid}/lessons/"


def _staff(school, slug, permissions):
    return create_membership(
        create_user(f"closure-{slug}@example.com"),
        school,
        permissions,
        categories=["B"],
    )


def _client(membership):
    return authenticated_client(membership.user)


def _enrollment(school, slug="a", *, instructor=None, internal_exam_passed=True):
    enrollment = create_enrollment(
        user=create_user(f"closure-student-{slug}@example.com", last_name="Kursant"),
        school=school,
        category="B",
        course_label="Standardowy",
        status=CourseEnrollmentStatus.ACTIVE,
        started_at=date(2026, 1, 10),
        theory_done=28,
        theory_required=30,
        practice_done=Decimal("30.00"),
        practice_required=Decimal("30.00"),
        assigned_instructor=instructor,
    )
    CourseRequirementStatus.objects.create(
        enrollment=enrollment,
        internal_theory_exam_passed=internal_exam_passed,
        internal_practical_exam_passed=internal_exam_passed,
    )
    return enrollment


def test_the_manager_closes_a_finished_course_and_the_hours_are_snapshotted():
    school = create_school("OSK Zamkniecie")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school)

    response = _client(manager).post(
        CLOSURE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"reason": "COMPLETED", "note": "Kurs ukończony."},
        format="json",
    )

    assert response.status_code == 201
    enrollment.refresh_from_db()
    assert enrollment.closed_at is not None
    assert enrollment.closure_reason == "COMPLETED"
    assert enrollment.closed_theory_hours == 28
    assert enrollment.closed_practice_hours == Decimal("30.00")
    assert enrollment.status == CourseEnrollmentStatus.INACTIVE


def test_closing_snapshots_the_combined_course_and_package_hours():
    """Driving-hour-balance lessons matched to this enrollment
    also credit `practice_done`, so the frozen closing snapshot must carry
    the combined total, not just the hours booked against the course plan."""
    school = create_school("OSK Zamkniecie Pakiet")
    manager = _staff(school, "manager-pakiet", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, "pakiet")
    enrollment.practice_done = Decimal("40.00")  # 30h z planu + 10h z pakietu
    enrollment.save(update_fields=["practice_done"])

    response = _client(manager).post(
        CLOSURE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"reason": "COMPLETED"},
        format="json",
    )

    assert response.status_code == 201
    enrollment.refresh_from_db()
    assert enrollment.closed_practice_hours == Decimal("40.00")


def test_closing_snapshots_the_ordinal_name_and_instructor_too():
    """Not only the hours freeze at closing, so does the rest of
    what the register prints for the entry."""
    school = create_school("OSK Zamkniecie Migawka")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    instructor = _staff(school, "instructor", OWNER_WORK_PERMISSIONS)
    instructor.instructor_record_number = "EWI-1234"
    instructor.save(update_fields=["instructor_record_number"])
    enrollment = _enrollment(school, instructor=instructor)

    response = _client(manager).post(
        CLOSURE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"reason": "COMPLETED"},
        format="json",
    )

    assert response.status_code == 201
    enrollment.refresh_from_db()
    assert enrollment.closed_ordinal == 1
    assert enrollment.student_name == "Kursant"
    assert enrollment.student_birth_date == enrollment.user.birth_date
    assert enrollment.closed_instructor_name == (
        f"{instructor.user.first_name} {instructor.user.last_name}".strip()
    )
    assert enrollment.closed_instructor_record_number == "EWI-1234"


def test_closing_leaves_an_already_anonymised_identity_untouched():
    """Closing must not overwrite the one copy of the
    name and birth date that erasure left on the enrollment with the live
    account it deliberately cleared."""
    school = create_school("OSK Zamkniecie Po Anonimizacji")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    student = create_user(
        "closure-student-anon@example.com",
        first_name="Ola",
        last_name="Kursantka",
        birth_date=date(2000, 3, 12),
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status=CourseEnrollmentStatus.ACTIVE,
        started_at=date(2026, 1, 10),
        theory_done=28,
        theory_required=30,
        practice_done=Decimal("30.00"),
        practice_required=Decimal("30.00"),
    )
    CourseRequirementStatus.objects.create(
        enrollment=enrollment,
        internal_theory_exam_passed=True,
        internal_practical_exam_passed=True,
    )

    anonymize_user(student)
    enrollment.refresh_from_db()
    assert enrollment.student_name == "Ola Kursantka"
    assert enrollment.student_birth_date == date(2000, 3, 12)

    response = _client(manager).post(
        CLOSURE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"reason": "COMPLETED"},
        format="json",
    )

    assert response.status_code == 201
    enrollment.refresh_from_db()
    assert enrollment.student_name == "Ola Kursantka"
    assert enrollment.student_birth_date == date(2000, 3, 12)


def test_an_interrupted_course_is_closed_the_same_way():
    """§ 17 treats interruption as the same event with different consequences."""
    school = create_school("OSK Przerwanie")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school)

    response = _client(manager).post(
        CLOSURE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"reason": "INTERRUPTED", "note": "Kursant zrezygnował."},
        format="json",
    )

    assert response.status_code == 201
    enrollment.refresh_from_db()
    assert enrollment.closure_reason == "INTERRUPTED"
    assert enrollment.closed_at is not None


def test_completing_refuses_a_course_with_unmet_conditions_and_names_them():
    """The register entry would read "ukończone" for good, so it waits for the same conditions as the certificate."""
    school = create_school("OSK Zamkniecie Braki")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, internal_exam_passed=False)

    response = _client(manager).post(
        CLOSURE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"reason": "COMPLETED"},
        format="json",
    )

    assert response.status_code == 400
    assert "course_requirements_unmet" in str(response.data["codes"])
    assert "Zdany egzamin wewnętrzny (teoria i praktyka)" in str(response.data)
    enrollment.refresh_from_db()
    assert enrollment.closed_at is None


def test_interrupting_is_allowed_whatever_the_conditions():
    school = create_school("OSK Przerwanie Braki")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, internal_exam_passed=False)

    response = _client(manager).post(
        CLOSURE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"reason": "INTERRUPTED"},
        format="json",
    )

    assert response.status_code == 201
    enrollment.refresh_from_db()
    assert enrollment.closure_reason == "INTERRUPTED"


def _lesson_on(enrollment, instructor, starts_at, status=DrivingLessonStatus.SCHEDULED):
    return create_driving_lesson(
        enrollment=enrollment,
        school=enrollment.school,
        instructor=instructor,
        category=get_category("B"),
        starts_at=starts_at,
        status=status,
    )


def test_closing_refuses_a_course_with_a_lesson_still_ahead_and_names_it():
    """A closed course cannot settle its lessons, so the office cancels them first."""
    school = create_school("OSK Zamkniecie Jazda")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school)
    starts_at = timezone.now() + timedelta(days=3)
    _lesson_on(enrollment, manager, starts_at)

    response = _client(manager).post(
        CLOSURE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"reason": "INTERRUPTED"},
        format="json",
    )

    assert response.status_code == 400
    assert "course_has_scheduled_lessons" in str(response.data["codes"])
    assert timezone.localtime(starts_at).strftime("%d.%m.%Y %H:%M") in str(response.data)
    enrollment.refresh_from_db()
    assert enrollment.closed_at is None


def test_closing_refuses_a_course_with_a_lesson_that_started_but_was_not_settled():
    """The frozen practice hours would miss a lesson already driven, so the office settles it first."""
    school = create_school("OSK Zamkniecie Jazda Rozpoczeta")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school)
    starts_at = timezone.now() - timedelta(hours=1)
    _lesson_on(enrollment, manager, starts_at)

    response = _client(manager).post(
        CLOSURE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"reason": "INTERRUPTED"},
        format="json",
    )

    assert response.status_code == 400
    assert "course_has_unsettled_lessons" in str(response.data["codes"])
    assert timezone.localtime(starts_at).strftime("%d.%m.%Y %H:%M") in str(response.data)
    assert "Zakończ je, oznacz nieobecność albo odwołaj je" in str(response.data)
    enrollment.refresh_from_db()
    assert enrollment.closed_at is None


@pytest.mark.parametrize("days", [3, -3], ids=["ahead", "past"])
def test_a_cancelled_lesson_does_not_hold_the_closure_up(days):
    school = create_school("OSK Zamkniecie Bez Przyszlych")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school)
    _lesson_on(
        enrollment,
        manager,
        timezone.now() + timedelta(days=days),
        status=DrivingLessonStatus.CANCELLED,
    )

    closed = close_course_enrollment(enrollment, reason="INTERRUPTED", closed_by=manager.user)

    assert closed.closed_at is not None


def test_a_long_list_of_lessons_ahead_is_cut_to_the_first_five():
    school = create_school("OSK Zamkniecie Wiele Jazd")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school)
    for day in range(1, 8):
        _lesson_on(enrollment, manager, timezone.now() + timedelta(days=day))

    with pytest.raises(ValidationError) as refused:
        close_course_enrollment(enrollment, reason="INTERRUPTED", closed_by=manager.user)

    message = str(refused.value.detail["detail"])
    assert len(re.findall(r"\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}", message)) == 5
    assert "i jeszcze 2." in message


def test_the_service_refuses_completion_with_the_missing_conditions():
    school = create_school("OSK Zamkniecie Serwis")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school, internal_exam_passed=False)
    enrollment.practice_done = Decimal("12.00")
    enrollment.save(update_fields=["practice_done"])

    with pytest.raises(ValidationError) as refused:
        close_course_enrollment(enrollment, reason="COMPLETED", closed_by=manager.user)

    assert refused.value.get_codes()["detail"] == "course_requirements_unmet"
    assert [str(label) for label in refused.value.detail["missing"]] == [
        "Odbyte w całości zajęcia praktyczne",
        "Zdany egzamin wewnętrzny (teoria i praktyka)",
    ]
    enrollment.refresh_from_db()
    assert enrollment.closed_at is None


def test_a_course_is_closed_only_once():
    """Reopening would falsify a register entry that has already been made; a
    course that resumes is a new enrollment."""
    school = create_school("OSK Zamkniecie Dwukrotne")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school)
    url = CLOSURE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid)
    client = _client(manager)

    first = client.post(url, {"reason": "COMPLETED"}, format="json")
    second = client.post(url, {"reason": "INTERRUPTED"}, format="json")

    assert first.status_code == 201
    assert second.status_code == 400
    enrollment.refresh_from_db()
    assert enrollment.closure_reason == "COMPLETED"


def test_a_finance_only_membership_cannot_close_a_course():
    """``canManageFinances`` alone used to read as ``is_manager``
    and close courses through it. ``canManageStudents`` reaches the endpoint's
    student-management gate; the refusal is about closing specifically."""
    school = create_school("OSK Zamkniecie Finanse")
    finance_only = _staff(
        school,
        "finance-only",
        {**EMPTY_WORK_PERMISSIONS, "canManageStudents": True, "canManageFinances": True},
    )
    enrollment = _enrollment(school)

    response = _client(finance_only).post(
        CLOSURE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"reason": "COMPLETED"},
        format="json",
    )

    assert response.status_code == 403
    enrollment.refresh_from_db()
    assert enrollment.closed_at is None


def test_a_membership_with_only_the_explicit_permission_can_close_a_course():
    school = create_school("OSK Zamkniecie Tylko Operacje")
    operations_only = _staff(
        school,
        "operations-only",
        {
            **EMPTY_WORK_PERMISSIONS,
            "canManageStudents": True,
            "canManageSchoolOperations": True,
        },
    )
    enrollment = _enrollment(school)

    response = _client(operations_only).post(
        CLOSURE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"reason": "COMPLETED"},
        format="json",
    )

    assert response.status_code == 201
    enrollment.refresh_from_db()
    assert enrollment.closed_at is not None


def test_the_front_desk_reads_the_state_but_does_not_close():
    school = create_school("OSK Zamkniecie Biuro")
    office = _staff(school, "office", OFFICE_WORK_PERMISSIONS)
    enrollment = _enrollment(school)
    url = CLOSURE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid)

    state = _client(office).get(url)
    attempt = _client(office).post(url, {"reason": "COMPLETED"}, format="json")

    assert state.status_code == 200
    assert state.data["closedAt"] is None
    assert attempt.status_code == 403
    enrollment.refresh_from_db()
    assert enrollment.closed_at is None


def test_a_closed_course_refuses_new_lessons():
    """The register entry is already written; a lesson added afterwards would
    make it wrong."""
    school = create_school("OSK Zamkniecie Jazdy")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    instructor = _staff(school, "instructor", OWNER_WORK_PERMISSIONS)
    create_weekly_availability(school, instructor)
    enrollment = _enrollment(school, instructor=instructor)
    vehicle = create_vehicle(school, get_category("B"))
    client = _client(manager)
    client.post(
        CLOSURE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"reason": "COMPLETED"},
        format="json",
    )

    starts_at = get_next_available_lesson_start()
    response = client.post(
        LESSONS_URL.format(uuid=school.uuid),
        {
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(instructor.user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            "startsAt": starts_at.isoformat(),
            "endsAt": (starts_at + timedelta(minutes=90)).isoformat(),
        },
        format="json",
    )

    assert response.status_code == 400
    assert "course_closed" in str(response.data["codes"])


def test_an_installment_on_a_closed_course_is_refused_without_naming_lessons():
    school = create_school("OSK Zamkniecie Raty")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school)
    close_course_enrollment(
        enrollment, reason=CourseClosureReason.COMPLETED, closed_by=manager.user
    )

    response = _client(manager).post(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/installments/",
        {"amount": 1200, "dueOn": "2030-09-01"},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["detail"] == (
        "Kurs jest zamknięty, więc nie można już w nim niczego zmieniać."
    )


@pytest.mark.parametrize(
    ("action", "body"),
    [("complete", {"completionNote": "Jazda po zamknięciu."}), ("no-show", {"note": ""})],
)
def test_a_lesson_booked_before_closing_cannot_be_settled_after_it(action, body):
    """A lesson still in the calendar of a closed course has its outcome refused
    here and hidden from both clients."""
    _student, instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture(
        starts_at=get_past_lesson_start()
    )
    # Closing refuses while the lesson is unsettled, so the closed state is written directly.
    CourseEnrollment.objects.filter(pk=enrollment.pk).update(
        closed_at=timezone.now(), status=CourseEnrollmentStatus.INACTIVE
    )
    client = authenticated_client(instructor_user)

    listing = client.get(LESSONS_URL.format(uuid=school.uuid), {"status": "SCHEDULED"})
    item = next(row for row in listing.data["items"] if row["uuid"] == str(lesson.uuid))
    assert (item["canComplete"], item["canMarkNoShow"]) == (False, False)

    response = client.post(
        f"{LESSONS_URL.format(uuid=school.uuid)}{lesson.uuid}/{action}/", body, format="json"
    )

    assert response.status_code == 400
    assert "course_closed" in str(response.data["codes"])
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.SCHEDULED


def test_the_state_lists_the_available_reasons_for_the_panel():
    school = create_school("OSK Zamkniecie Powody")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school)

    response = _client(manager).get(
        CLOSURE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid)
    )

    values = {reason["value"] for reason in response.data["reasons"]}
    assert values == {"COMPLETED", "INTERRUPTED"}
    assert all(reason["label"] for reason in response.data["reasons"])


def test_closing_refuses_a_course_with_an_internal_exam_still_ahead_and_names_it():
    """A closed course cannot take the exam's result, so the office cancels it first."""
    school = create_school("OSK Zamkniecie Egzamin")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school)
    scheduled_at = timezone.now() + timedelta(days=3)
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=scheduled_at,
    )

    response = _client(manager).post(
        CLOSURE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"reason": "INTERRUPTED"},
        format="json",
    )

    assert response.status_code == 400
    assert "course_has_scheduled_exams" in str(response.data["codes"])
    assert timezone.localtime(scheduled_at).strftime("%d.%m.%Y %H:%M") in str(response.data)
    enrollment.refresh_from_db()
    assert enrollment.closed_at is None


@pytest.mark.parametrize("hours_ago", [1, None], ids=["term-passed", "no-term"])
def test_closing_refuses_a_course_with_an_internal_exam_still_waiting_for_its_result(hours_ago):
    """Neither a result nor a cancellation reaches the exam of a closed course, so it would stay scheduled."""
    school = create_school("OSK Zamkniecie Egzamin Bez Wyniku")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school)
    scheduled_at = None if hours_ago is None else timezone.now() - timedelta(hours=hours_ago)
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=scheduled_at,
    )

    response = _client(manager).post(
        CLOSURE_URL.format(uuid=school.uuid, enrollment=enrollment.uuid),
        {"reason": "INTERRUPTED"},
        format="json",
    )

    assert response.status_code == 400
    assert "course_has_unsettled_exams" in str(response.data["codes"])
    term = (
        "bez terminu"
        if scheduled_at is None
        else timezone.localtime(scheduled_at).strftime("%d.%m.%Y %H:%M")
    )
    assert term in str(response.data)
    enrollment.refresh_from_db()
    assert enrollment.closed_at is None


@pytest.mark.parametrize("status", [CourseExamStatus.FAILED, CourseExamStatus.CANCELLED])
def test_a_settled_internal_exam_does_not_hold_the_closure_up(status):
    school = create_school("OSK Zamkniecie Egzamin Rozliczony")
    manager = _staff(school, "manager", OWNER_WORK_PERMISSIONS)
    enrollment = _enrollment(school)
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=status,
        scheduled_at=timezone.now() - timedelta(days=2),
    )

    closed = close_course_enrollment(enrollment, reason="INTERRUPTED", closed_by=manager.user)

    assert closed.closed_at is not None
