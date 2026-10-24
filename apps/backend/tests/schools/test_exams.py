from datetime import UTC, date, datetime, timedelta
from uuid import uuid4

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseEnrollmentStatus,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CourseRequirementStatus,
    SchoolStaffMembershipStatus,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, OWNER_WORK_PERMISSIONS
from apps.users.models import UserNotification, UserNotificationPreferences, UserNotificationType
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


def test_school_course_exams_can_be_managed_and_sync_readiness():
    manager = create_user("exam-manager@example.com")
    student = create_user("exam-student@example.com", first_name="Jan", last_name="Egzamin")
    school = create_school("OSK Egzaminy")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": "INTERNAL",
            "examinerUuid": str(manager.uuid),
            "examType": "THEORY",
            "status": "PASSED",
            "scheduledAt": "2026-06-10T09:00:00Z",
            "theoryPoints": 72,
            "resultNote": "Dobry wynik egzaminu wewnętrznego.",
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["examKind"] == "INTERNAL"
    assert response.data["examType"] == "THEORY"
    assert response.data["status"] == "PASSED"
    assert CourseExam.objects.filter(enrollment=enrollment).count() == 1

    requirement_status = CourseRequirementStatus.objects.get(enrollment=enrollment)
    assert requirement_status.internal_theory_exam_passed is True
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.EXAM_RESULT,
    ).exists()

    list_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {"status": "PASSED"},
    )

    assert list_response.status_code == 200
    assert list_response.data["totalCount"] == 1
    assert list_response.data["passedCount"] == 1
    assert list_response.data["items"][0]["studentName"] == "Jan Egzamin"
    # The exam dialog labels its own row with the course start date.
    assert list_response.data["items"][0]["startedAt"] == "2026-01-10"


def test_a_student_who_turned_off_exam_reminders_gets_no_exam_notification():
    """The switch has to gate the notification it names."""
    manager = create_user("exam-reminders-manager@example.com")
    student = create_user("exam-reminders-student@example.com")
    UserNotificationPreferences.objects.create(user=student, exam_reminders=False)
    school = create_school("OSK Bez Przypomnien")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": "INTERNAL",
            "examinerUuid": str(manager.uuid),
            "examType": "THEORY",
            "status": "PASSED",
            "scheduledAt": "2026-06-10T09:00:00Z",
            "theoryPoints": 72,
            "resultNote": "Dobry wynik egzaminu wewnętrznego.",
        },
        format="json",
    )

    assert response.status_code == 201
    assert not UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.EXAM_RESULT,
    ).exists()


def test_exam_result_notification_names_the_date_and_theory_points():
    """The message must carry enough to tell one exam from another."""
    manager = create_user("exam-result-manager@example.com")
    student = create_user("exam-result-student@example.com")
    school = create_school("OSK Wyniki")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": "INTERNAL",
            "examinerUuid": str(manager.uuid),
            "examType": "THEORY",
            "status": "PASSED",
            "scheduledAt": "2026-06-10T09:00:00Z",
            "theoryPoints": 72,
        },
        format="json",
    )

    assert response.status_code == 201
    expected_date = timezone.localtime(datetime(2026, 6, 10, 9, 0, tzinfo=UTC)).strftime(
        "%d.%m.%Y %H:%M"
    )
    notification = UserNotification.objects.get(
        user=student,
        type=UserNotificationType.EXAM_RESULT,
    )
    assert notification.message == (
        f"Oznaczono egzamin wewnętrzny teoretyczny z {expected_date} jako zdany (72 pkt)."
    )


def test_exam_result_notification_for_practical_omits_points_but_keeps_date():
    """A practical exam has no `theoryPoints`, so only the date disambiguates it."""
    manager = create_user("exam-result-practical-manager@example.com")
    student = create_user("exam-result-practical-student@example.com")
    school = create_school("OSK Wyniki Praktyczne")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": "INTERNAL",
            "examinerUuid": str(manager.uuid),
            "examType": "PRACTICAL",
            "status": "FAILED",
            "scheduledAt": "2026-06-11T10:00:00Z",
        },
        format="json",
    )

    assert response.status_code == 201
    expected_date = timezone.localtime(datetime(2026, 6, 11, 10, 0, tzinfo=UTC)).strftime(
        "%d.%m.%Y %H:%M"
    )
    notification = UserNotification.objects.get(
        user=student,
        type=UserNotificationType.EXAM_RESULT,
    )
    assert expected_date in notification.message
    assert "pkt" not in notification.message
    assert "niezdany" in notification.message


def test_two_exam_results_for_the_same_student_produce_distinguishable_notifications():
    """Two exams must not read as one duplicated message."""
    manager = create_user("exam-result-two-manager@example.com")
    student = create_user("exam-result-two-student@example.com")
    school = create_school("OSK Dwa Podejscia")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(manager)

    first = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": "INTERNAL",
            "examinerUuid": str(manager.uuid),
            "examType": "THEORY",
            "status": "FAILED",
            "scheduledAt": "2026-01-20T09:00:00Z",
            "theoryPoints": 40,
        },
        format="json",
    )
    second = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": "INTERNAL",
            "examinerUuid": str(manager.uuid),
            "examType": "THEORY",
            "status": "PASSED",
            "scheduledAt": "2026-06-20T09:00:00Z",
            "theoryPoints": 72,
        },
        format="json",
    )

    assert first.status_code == 201
    assert second.status_code == 201
    messages = set(
        UserNotification.objects.filter(
            user=student,
            type=UserNotificationType.EXAM_RESULT,
        ).values_list("message", flat=True)
    )
    assert len(messages) == 2


def test_school_staff_can_not_manage_state_exams():
    manager = create_user("word-school-manager@example.com")
    student = create_user("word-school-student@example.com")
    school = create_school("OSK Bez WORD")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(manager)

    create_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": CourseExamKind.STATE,
            "examType": CourseExamType.PRACTICAL,
            "status": CourseExamStatus.SCHEDULED,
            "scheduledAt": "2026-07-01T10:30:00Z",
        },
        format="json",
    )
    exam = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=datetime(2026, 6, 10, 9, 0, tzinfo=UTC),
    )
    update_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/exams/{exam.uuid}/",
        {"status": CourseExamStatus.CANCELLED},
        format="json",
    )

    assert create_response.status_code == 400
    assert create_response.data["codes"] == ["internal_only"]
    assert update_response.status_code == 400
    assert update_response.data["codes"] == ["internal_only"]
    assert (
        CourseExam.objects.filter(
            enrollment=enrollment,
            kind=CourseExamKind.STATE,
        ).count()
        == 1
    )
    exam.refresh_from_db()
    assert exam.status == CourseExamStatus.SCHEDULED


def test_state_exam_notification_keeps_word_as_an_acronym():
    student = create_user("word-acronym-student@example.com")
    school = create_school("OSK WORD Skrot")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    response = authenticated_client(student).post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/",
        {"examType": "PRACTICAL", "status": "SCHEDULED", "scheduledAt": "2026-07-01T10:30:00Z"},
        format="json",
    )

    assert response.status_code == 201
    expected_date = timezone.localtime(datetime(2026, 7, 1, 10, 30, tzinfo=UTC)).strftime(
        "%d.%m.%Y %H:%M"
    )
    notification = UserNotification.objects.get(
        user=student, type=UserNotificationType.EXAM_SCHEDULED
    )
    assert (
        notification.message == f"Twój egzamin WORD praktyczny jest zaplanowany na {expected_date}."
    )


def test_student_can_add_state_exam_date_to_own_course():
    student = create_user("word-student@example.com")
    school = create_school("OSK WORD")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(student)

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/",
        {
            "examType": "PRACTICAL",
            "status": "SCHEDULED",
            "scheduledAt": "2026-07-01T10:30:00Z",
            "resultNote": "Termin wpisany przez kursanta.",
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["examKind"] == CourseExamKind.STATE
    assert response.data["examType"] == CourseExamType.PRACTICAL

    exam = CourseExam.objects.get(enrollment=enrollment)
    assert exam.kind == CourseExamKind.STATE
    assert exam.status == CourseExamStatus.SCHEDULED
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.EXAM_SCHEDULED,
    ).exists()

    forbidden_response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/",
        {
            "examKind": "INTERNAL",
            "examType": "THEORY",
            "status": "PASSED",
            "scheduledAt": "2026-06-10T09:00:00Z",
            "examinerUuid": str(uuid4()),
        },
        format="json",
    )

    assert forbidden_response.status_code == 400
    assert forbidden_response.data["codes"] == ["state_only"]


def test_student_can_add_state_practical_exam_date_with_explicit_null_result_fields():
    """A client sending null for its optional result fields must not trip the admin-only
    guard meant for a real result.
    """
    student = create_user("word-null-result-student@example.com")
    school = create_school("OSK WORD Null")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(student)

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/",
        {
            "examType": "PRACTICAL",
            "status": "SCHEDULED",
            "scheduledAt": "2026-07-01T10:30:00Z",
            "theoryPoints": None,
            "practicePassed": None,
            "resultNote": "",
        },
        format="json",
    )

    assert response.status_code == 201
    exam = CourseExam.objects.get(enrollment=enrollment)
    assert exam.kind == CourseExamKind.STATE
    assert exam.type == CourseExamType.PRACTICAL
    assert exam.practice_passed is None


def test_student_can_edit_state_practical_exam_note_after_result_was_recorded_elsewhere():
    """`validate()` defaults `practicePassed` from the stored value, and an unrelated edit must not
    read that default as a submitted result and lock the exam.
    """
    student = create_user("word-existing-result-student@example.com")
    school = create_school("OSK WORD Existing Result")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    exam = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.PASSED,
        practice_passed=True,
        scheduled_at=datetime(2026, 6, 10, 9, 0, tzinfo=UTC),
    )

    client = authenticated_client(student)

    response = client.patch(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/{exam.uuid}/",
        {"resultNote": "Zdane za pierwszym podejsciem."},
        format="json",
    )

    assert response.status_code == 200
    exam.refresh_from_db()
    assert exam.practice_passed is True
    assert exam.result_note == "Zdane za pierwszym podejsciem."


def test_student_cannot_erase_recorded_state_practical_result_by_submitting_null():
    """An explicit `practicePassed: null` must not blank a stored result:
    changing it, to null included, still needs the admin-only guard.
    """
    student = create_user("word-erase-attempt-student@example.com")
    school = create_school("OSK WORD Erase Attempt")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    exam = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.FAILED,
        practice_passed=False,
        scheduled_at=datetime(2026, 6, 10, 9, 0, tzinfo=UTC),
    )

    client = authenticated_client(student)

    response = client.patch(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/{exam.uuid}/",
        {"status": "SCHEDULED", "practicePassed": None},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == {"nonFieldErrors": ["state_practical_result_admin_only"]}
    exam.refresh_from_db()
    assert exam.status == CourseExamStatus.FAILED
    assert exam.practice_passed is False


def _recorded_word_practical(slug):
    student = create_user(f"word-recorded-{slug}-student@example.com")
    manager = create_user(f"word-recorded-{slug}-manager@example.com")
    school = create_school(f"OSK WORD Wpisany {slug}")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    exam = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.FAILED,
        practice_passed=False,
        scheduled_at=datetime(2026, 6, 10, 9, 0, tzinfo=UTC),
    )
    return student, manager, school, enrollment, exam


def test_school_office_can_not_turn_a_word_exam_into_an_internal_one():
    """The kind sent was checked, not the kind stored, so the office could take a WORD failure off the pass rate."""
    _student, manager, school, _enrollment, exam = _recorded_word_practical("kind")

    response = authenticated_client(manager).patch(
        f"/api/v1/schools/memberships/{school.uuid}/exams/{exam.uuid}/",
        {"examKind": CourseExamKind.INTERNAL, "examinerUuid": str(manager.uuid)},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == ["internal_only"]
    exam.refresh_from_db()
    assert (exam.kind, exam.status) == (CourseExamKind.STATE, CourseExamStatus.FAILED)


@pytest.mark.parametrize(
    "change",
    [
        {"status": CourseExamStatus.CANCELLED},
        {"status": CourseExamStatus.SCHEDULED},
        {"examType": CourseExamType.THEORY, "practicePassed": None},
        {"scheduledAt": "2026-03-10T09:00:00Z"},
    ],
    ids=["cancelled", "scheduled", "theory", "term"],
)
def test_student_can_not_move_a_recorded_word_practical_out_of_the_pass_rate(change):
    student, _manager, _school, enrollment, exam = _recorded_word_practical("move")

    response = authenticated_client(student).patch(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/{exam.uuid}/",
        change,
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == {"nonFieldErrors": ["state_practical_result_locked"]}
    exam.refresh_from_db()
    assert (exam.status, exam.type, exam.practice_passed, exam.scheduled_at) == (
        CourseExamStatus.FAILED,
        CourseExamType.PRACTICAL,
        False,
        datetime(2026, 6, 10, 9, 0, tzinfo=UTC),
    )


@pytest.mark.parametrize("body", [[], "x"], ids=["list", "string"])
@pytest.mark.parametrize("route", ["create", "update"])
def test_a_learner_exam_body_that_is_not_an_object_gets_a_400(route, body):
    student, _manager, _school, enrollment, exam = _recorded_word_practical(f"body-{route}")
    url = f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/"
    client = authenticated_client(student)

    if route == "create":
        response = client.post(url, body, format="json")
    else:
        response = client.patch(f"{url}{exam.uuid}/", body, format="json")

    assert response.status_code == 400
    assert "Oczekiwano" in str(response.data)
    assert CourseExam.objects.filter(enrollment=enrollment).count() == 1


def test_practical_exam_attempts_summary_uses_state_practical_results_only():
    manager = create_user("attempt-manager@example.com")
    student = create_user("attempt-student@example.com", first_name="Anna", last_name="WORD")
    school = create_school("OSK Zdawalnosc")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.PASSED,
        practice_passed=True,
    )
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.FAILED,
        practice_passed=False,
    )
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.SCHEDULED,
    )
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.PASSED,
        practice_passed=True,
    )

    client = authenticated_client(manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/practical-exam-attempts/",
    )

    assert response.status_code == 200
    assert response.data["summary"] == {
        "passRate": None,
        "totalAttempts": 3,
        "countedAttempts": 2,
        "passedAttempts": 1,
        "failedAttempts": 1,
        "scheduledAttempts": 1,
        "cancelledAttempts": 0,
        "scope": "school",
    }
    assert response.data["items"][0]["examKind"] == CourseExamKind.STATE
    assert response.data["items"][0]["examType"] == CourseExamType.PRACTICAL


def test_state_practical_exam_result_can_not_be_set_through_school_or_student_api():
    manager = create_user("word-result-manager@example.com")
    student = create_user("word-result-student@example.com")
    school = create_school("OSK Wynik WORD")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(manager)
    school_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": CourseExamKind.STATE,
            "examType": CourseExamType.PRACTICAL,
            "status": CourseExamStatus.PASSED,
            "scheduledAt": "2026-06-10T09:00:00Z",
        },
        format="json",
    )

    client = authenticated_client(student)
    student_response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/",
        {
            "examType": CourseExamType.PRACTICAL,
            "status": CourseExamStatus.FAILED,
            "scheduledAt": "2026-06-10T09:00:00Z",
        },
        format="json",
    )

    assert school_response.status_code == 400
    assert school_response.data["codes"] == {
        "nonFieldErrors": ["state_practical_result_admin_only"]
    }
    assert student_response.status_code == 400
    assert student_response.data["codes"] == {
        "nonFieldErrors": ["state_practical_result_admin_only"]
    }
    assert CourseExam.objects.filter(enrollment=enrollment).count() == 0


def test_student_cannot_add_exam_to_inactive_own_enrollment():
    student = create_user("exam-inactive-own-student@example.com")
    school = create_school("OSK Nieaktywny Student")
    inactive_enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="COMPLETED",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(student)

    response = client.post(
        f"/api/v1/schools/my-courses/{inactive_enrollment.uuid}/exams/",
        {
            "examType": "PRACTICAL",
            "status": "SCHEDULED",
            "scheduledAt": "2026-07-01T10:30:00Z",
        },
        format="json",
    )

    assert response.status_code == 404
    assert CourseExam.objects.filter(enrollment=inactive_enrollment).count() == 0


def test_an_instructor_lists_exams_only_for_their_own_students():
    """`exams:view` in the instructor preset follows the roster scope on this route too,
    since an exam row names the student and their category.
    """
    school = create_school("OSK Zakres egzaminów")
    instructor = create_membership(
        create_user("exam-scope-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
    )
    mine = create_enrollment(
        user=create_user("exam-scope-mine@example.com", first_name="Moja", last_name="Kursantka"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        assigned_instructor=instructor,
    )
    theirs = create_enrollment(
        user=create_user("exam-scope-theirs@example.com", first_name="Obcy", last_name="Kursant"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    for enrollment in (mine, theirs):
        CourseExam.objects.create(
            enrollment=enrollment,
            school=school,
            kind=CourseExamKind.INTERNAL,
            type=CourseExamType.THEORY,
            status=CourseExamStatus.SCHEDULED,
        )

    client = authenticated_client(instructor.user)
    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/exams/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert [item["studentName"] for item in response.data["items"]] == ["Moja Kursantka"]
    # The counters are built from the same queryset, so a scoped list with
    # school-wide badges would be a leak that looks like a rounding error.
    assert response.data["scheduledCount"] == 1


def test_the_pass_rate_stays_school_wide_while_the_attempts_follow_the_scope():
    """The published pass rate is school-wide, like the public listing,
    while each attempt row names a student and follows the roster scope.
    """
    school = create_school("OSK Zdawalność")
    # The instructor preset alone cannot open this route: reading the pass
    # rate is the quality module's key, not the exam module's.
    instructor = create_membership(
        create_user("rate-scope-instructor@example.com"),
        school,
        {**INSTRUCTOR_WORK_PERMISSIONS, "canViewReviews": True},
    )
    mine = create_enrollment(
        user=create_user("rate-mine@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        assigned_instructor=instructor,
    )
    theirs = create_enrollment(
        user=create_user("rate-theirs@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    for enrollment in (mine, theirs):
        CourseExam.objects.create(
            enrollment=enrollment,
            school=school,
            kind=CourseExamKind.STATE,
            type=CourseExamType.PRACTICAL,
            status=CourseExamStatus.PASSED,
            practice_passed=True,
        )

    client = authenticated_client(instructor.user)
    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/practical-exam-attempts/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["summary"]["totalAttempts"] == 2
    assert response.data["summary"]["passedAttempts"] == 2


def test_school_can_correct_a_misassigned_internal_exam_by_reassigning_it():
    """The panel could not move a wrongly-assigned internal exam
    to the right student, and the API itself did so silently, with neither
    student notified and the wrongly-assigned student's readiness left stale."""
    manager = create_user("reassign-manager@example.com")
    wrong_student = create_user(
        "reassign-wrong@example.com", first_name="Kinga", last_name="Pomylona"
    )
    right_student = create_user(
        "reassign-right@example.com", first_name="Karol", last_name="Kursant"
    )
    school = create_school("OSK Korekta")
    manager_membership = create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    wrong_enrollment = create_enrollment(
        user=wrong_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    right_enrollment = create_enrollment(
        user=right_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    exam = CourseExam.objects.create(
        enrollment=wrong_enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.PASSED,
        theory_points=70,
        scheduled_at=datetime(2026, 6, 10, 9, 0, tzinfo=UTC),
        examiner=manager_membership,
    )
    CourseRequirementStatus.objects.create(
        enrollment=wrong_enrollment,
        internal_theory_exam_passed=True,
    )

    client = authenticated_client(manager)
    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/exams/{exam.uuid}/",
        {
            "enrollmentUuid": str(right_enrollment.uuid),
            "examType": "THEORY",
            "status": "PASSED",
            "theoryPoints": 70,
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["enrollmentUuid"] == str(right_enrollment.uuid)
    exam.refresh_from_db()
    assert exam.enrollment_id == right_enrollment.id

    wrong_enrollment_status = CourseRequirementStatus.objects.get(enrollment=wrong_enrollment)
    assert wrong_enrollment_status.internal_theory_exam_passed is False

    right_enrollment_status = CourseRequirementStatus.objects.get(enrollment=right_enrollment)
    assert right_enrollment_status.internal_theory_exam_passed is True

    assert UserNotification.objects.filter(
        user=wrong_student,
        type=UserNotificationType.EXAM_REASSIGNED,
    ).exists()
    assert UserNotification.objects.filter(
        user=right_student,
        type=UserNotificationType.EXAM_REASSIGNED,
    ).exists()


def test_a_scoped_instructor_can_not_reassign_an_exam_outside_their_own_students():
    """An instructor granted `exams:manage` by hand reaches only their own students,
    so reassigning an exam outside that scope is refused like reading it.
    """
    school = create_school("OSK Zakres Przepisania")
    instructor = create_membership(
        create_user("reassign-scope-instructor@example.com"),
        school,
        {**INSTRUCTOR_WORK_PERMISSIONS, "canManageExams": True},
    )
    mine = create_enrollment(
        user=create_user("reassign-scope-mine@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        assigned_instructor=instructor,
    )
    theirs = create_enrollment(
        user=create_user("reassign-scope-theirs@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    exam = CourseExam.objects.create(
        enrollment=mine,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=datetime(2026, 6, 10, 9, 0, tzinfo=UTC),
        examiner=instructor,
    )

    client = authenticated_client(instructor.user)
    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/exams/{exam.uuid}/",
        {"enrollmentUuid": str(theirs.uuid)},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == ["school_mismatch"]
    exam.refresh_from_db()
    assert exam.enrollment_id == mine.id
    assert not UserNotification.objects.filter(
        user=theirs.user,
        type=UserNotificationType.EXAM_REASSIGNED,
    ).exists()


def test_a_scoped_instructor_can_not_create_an_exam_for_a_student_outside_their_scope():
    """The same object-scope gap, on creation instead of correction: the object scope
    that already narrows the exam list must also narrow which enrollment a
    new internal exam can be filed against."""
    school = create_school("OSK Zakres Dodania")
    instructor = create_membership(
        create_user("create-scope-instructor@example.com"),
        school,
        {**INSTRUCTOR_WORK_PERMISSIONS, "canManageExams": True},
    )
    theirs = create_enrollment(
        user=create_user("create-scope-theirs@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(instructor.user)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(theirs.uuid),
            "examKind": "INTERNAL",
            "examType": "THEORY",
            "status": "SCHEDULED",
            "scheduledAt": "2026-06-10T09:00:00Z",
            "examinerUuid": str(instructor.user.uuid),
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == ["school_mismatch"]
    assert not CourseExam.objects.filter(enrollment=theirs).exists()


def test_reassigning_an_internal_exam_to_another_school_is_rejected():
    manager = create_user("reassign-cross-school-manager@example.com")
    student = create_user("reassign-cross-school-student@example.com")
    outsider = create_user("reassign-cross-school-outsider@example.com")
    school = create_school("OSK Korekta Obca A")
    other_school = create_school("OSK Korekta Obca B")
    manager_membership = create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    other_school_enrollment = create_enrollment(
        user=outsider,
        school=other_school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    exam = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=datetime(2026, 6, 10, 9, 0, tzinfo=UTC),
        examiner=manager_membership,
    )

    client = authenticated_client(manager)
    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/exams/{exam.uuid}/",
        {"enrollmentUuid": str(other_school_enrollment.uuid)},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == ["school_mismatch"]
    exam.refresh_from_db()
    assert exam.enrollment_id == enrollment.id


def test_office_can_record_the_examiner_and_the_scope_of_an_internal_exam():
    """The examiner and the exam scope had model fields and a read
    path (the sheet), but no write path anywhere. This is what closes it."""
    manager = create_user("examiner-record-manager@example.com")
    examiner_user = create_user(
        "examiner-record-examiner@example.com", first_name="Ewa", last_name="Egzaminator"
    )
    student = create_user("examiner-record-student@example.com")
    school = create_school("OSK Egzaminator")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    examiner_membership = create_membership(examiner_user, school, INSTRUCTOR_WORK_PERMISSIONS)
    examiner_membership.permissions = {**examiner_membership.permissions, "canManageExams": True}
    examiner_membership.save(update_fields=["permissions"])
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": "INTERNAL",
            "examType": "PRACTICAL",
            "status": "PASSED",
            "scheduledAt": "2026-06-10T09:00:00Z",
            "practicePassed": True,
            "examinerUuid": str(examiner_user.uuid),
            "courseScope": "Plac manewrowy i jazda w ruchu miejskim",
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["examinerUuid"] == examiner_user.uuid
    assert response.data["courseScope"] == "Plac manewrowy i jazda w ruchu miejskim"

    exam = CourseExam.objects.get(enrollment=enrollment)
    assert exam.examiner_id == examiner_membership.id
    assert exam.course_scope == "Plac manewrowy i jazda w ruchu miejskim"

    sheet_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/exams/{exam.uuid}/sheet/"
    )
    assert sheet_response.status_code == 200
    assert sheet_response.data["examinerName"] == "Ewa Egzaminator"
    assert sheet_response.data["courseScope"] == "Plac manewrowy i jazda w ruchu miejskim"


def test_examiner_must_belong_to_the_same_school():
    manager = create_user("examiner-cross-school-manager@example.com")
    outside_examiner = create_user("examiner-cross-school-outsider@example.com")
    student = create_user("examiner-cross-school-student@example.com")
    school = create_school("OSK Egzaminator Wlasna")
    other_school = create_school("OSK Egzaminator Obca")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    create_membership(
        outside_examiner,
        other_school,
        {**INSTRUCTOR_WORK_PERMISSIONS, "canManageExams": True},
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": "INTERNAL",
            "examType": "THEORY",
            "status": "SCHEDULED",
            "scheduledAt": "2026-06-10T09:00:00Z",
            "examinerUuid": str(outside_examiner.uuid),
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == ["examiner_invalid"]
    assert not CourseExam.objects.filter(enrollment=enrollment).exists()


def test_examiner_must_have_exam_management_permission():
    manager = create_user("examiner-no-permission-manager@example.com")
    plain_instructor = create_user("examiner-no-permission-instructor@example.com")
    student = create_user("examiner-no-permission-student@example.com")
    school = create_school("OSK Egzaminator Bez Uprawnien")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    create_membership(plain_instructor, school, INSTRUCTOR_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": "INTERNAL",
            "examType": "THEORY",
            "status": "SCHEDULED",
            "scheduledAt": "2026-06-10T09:00:00Z",
            "examinerUuid": str(plain_instructor.uuid),
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == ["examiner_invalid"]
    assert not CourseExam.objects.filter(enrollment=enrollment).exists()


def test_examiner_and_scope_are_rejected_for_a_state_exam():
    """A WORD term is the state's document, not the school's own (the signed
    sheet covers only the internal exam)."""
    student = create_user("examiner-state-student@example.com")
    school = create_school("OSK Egzaminator WORD")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(student)
    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/",
        {
            "examType": "PRACTICAL",
            "status": "SCHEDULED",
            "scheduledAt": "2026-06-10T09:00:00Z",
            "courseScope": "Plac manewrowy",
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == {"courseScope": ["course_scope_internal_only"]}
    assert not CourseExam.objects.filter(enrollment=enrollment).exists()


def test_examiner_and_scope_can_not_be_changed_after_the_sheet_is_signed():
    manager = create_user("examiner-locked-manager@example.com")
    original_examiner = create_user("examiner-locked-original@example.com")
    other_examiner = create_user("examiner-locked-other@example.com")
    student = create_user("examiner-locked-student@example.com")
    school = create_school("OSK Egzaminator Podpisany")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    original_membership = create_membership(
        original_examiner, school, {**INSTRUCTOR_WORK_PERMISSIONS, "canManageExams": True}
    )
    create_membership(
        other_examiner, school, {**INSTRUCTOR_WORK_PERMISSIONS, "canManageExams": True}
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    exam = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.PASSED,
        theory_points=68,
        examiner=original_membership,
        course_scope="Plac manewrowy",
        examiner_signed_at=datetime(2026, 6, 1, 10, 0, tzinfo=UTC),
    )

    client = authenticated_client(manager)
    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/exams/{exam.uuid}/",
        {
            "examinerUuid": str(other_examiner.uuid),
            "courseScope": "Ruch miejski",
        },
        format="json",
    )

    assert response.status_code == 400
    exam.refresh_from_db()
    assert exam.examiner_id == original_membership.id
    assert exam.course_scope == "Plac manewrowy"


def _signed_internal_exam(slug):
    manager = create_user(f"sheet-term-{slug}-manager@example.com")
    school = create_school(f"OSK Arkusz Termin {slug}")
    examiner = create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=create_user(f"sheet-term-{slug}-student@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    exam = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.PASSED,
        theory_points=68,
        scheduled_at=datetime(2026, 5, 28, 9, 0, 30, tzinfo=UTC),
        result_note="Opis przebiegu.",
        examiner=examiner,
        examiner_signed_at=datetime(2026, 6, 1, 10, 0, tzinfo=UTC),
    )
    url = f"/api/v1/schools/memberships/{school.uuid}/exams/{exam.uuid}/"
    return authenticated_client(manager), url, manager, exam


@pytest.mark.parametrize(
    "change",
    [{"scheduledAt": "2026-05-27T09:00:00Z"}, {"resultNote": "Inny opis."}],
    ids=["term", "note"],
)
def test_the_term_and_the_note_of_a_signed_sheet_can_not_be_changed(change):
    """The sheet prints both above the examiner's signature."""
    client, url, _manager, exam = _signed_internal_exam(next(iter(change)))

    response = client.patch(url, change, format="json")

    assert response.status_code == 400
    assert "exam_sheet_signed" in str(response.data["codes"])
    exam.refresh_from_db()
    assert exam.scheduled_at == datetime(2026, 5, 28, 9, 0, 30, tzinfo=UTC)
    assert exam.result_note == "Opis przebiegu."


def test_resending_the_unchanged_form_of_a_signed_sheet_is_accepted():
    """The panel form keeps the term to the minute and may pad the note with spaces."""
    client, url, manager, exam = _signed_internal_exam("resend")

    response = client.patch(
        url,
        {
            "enrollmentUuid": str(exam.enrollment.uuid),
            "examKind": CourseExamKind.INTERNAL,
            "examType": CourseExamType.THEORY,
            "status": CourseExamStatus.PASSED,
            "scheduledAt": "2026-05-28T09:00:00Z",
            "theoryPoints": 68,
            "resultNote": "  Opis przebiegu.  ",
            "examinerUuid": str(manager.uuid),
        },
        format="json",
    )

    assert response.status_code == 200
    exam.refresh_from_db()
    assert exam.result_note == "Opis przebiegu."


def test_examiner_options_lists_only_staff_who_can_manage_exams():
    manager = create_user("examiner-options-manager@example.com")
    plain_instructor = create_user(
        "examiner-options-plain@example.com", first_name="Piotr", last_name="Prosty"
    )
    exam_manager_instructor = create_user(
        "examiner-options-eligible@example.com", first_name="Ala", last_name="Uprawniona"
    )
    school = create_school("OSK Lista Egzaminatorow")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    create_membership(plain_instructor, school, INSTRUCTOR_WORK_PERMISSIONS)
    create_membership(
        exam_manager_instructor,
        school,
        {**INSTRUCTOR_WORK_PERMISSIONS, "canManageExams": True},
    )

    client = authenticated_client(manager)
    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/exams/examiner-options/")

    assert response.status_code == 200
    names = [option["name"] for option in response.data]
    assert "Ala Uprawniona" in names
    assert "Piotr Prosty" not in names


def test_student_options_list_every_active_learner_not_just_the_first_page():
    """The dialog offers a closed list, and the roster endpoint clamps a
    page to 100 without saying so, so a school with 101 active learners could
    not name the hundred and first on an exam at all."""
    manager = create_user("student-options-manager@example.com")
    school = create_school("OSK Setka Kursantow")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    for index in range(101):
        create_enrollment(
            user=create_user(f"student-options-{index}@example.com"),
            school=school,
            category="B",
            course_label="Standardowy",
            status=CourseEnrollmentStatus.ACTIVE,
            started_at=date(2026, 1, 10),
        )
    closed = create_enrollment(
        user=create_user("student-options-closed@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status=CourseEnrollmentStatus.INACTIVE,
        started_at=date(2026, 1, 10),
    )

    response = authenticated_client(manager).get(
        f"/api/v1/schools/memberships/{school.uuid}/exams/student-options/"
    )

    assert response.status_code == 200
    uuids = [option["uuid"] for option in response.data]
    assert len(uuids) == 101
    assert str(closed.uuid) not in uuids
    assert set(response.data[0]) == {"uuid", "fullName", "category", "startedAt"}


def test_student_options_are_refused_to_a_member_who_may_not_record_exams():
    """The picker is gated like the write it feeds, so it offers nothing the
    exam endpoint would refuse to save."""
    instructor = create_user("student-options-instructor@example.com")
    school = create_school("OSK Opcje Bez Uprawnien")
    create_membership(instructor, school, INSTRUCTOR_WORK_PERMISSIONS)

    response = authenticated_client(instructor).get(
        f"/api/v1/schools/memberships/{school.uuid}/exams/student-options/"
    )

    assert response.status_code == 403


def test_editing_an_unrelated_field_keeps_a_now_ineligible_recorded_examiner():
    """The form resubmits the whole exam, so an unchanged examiner is not re-validated,
    or a deactivated examiner would lock every future edit.
    """
    manager = create_user("examiner-stale-manager@example.com")
    examiner_user = create_user(
        "examiner-stale-examiner@example.com", first_name="Ewa", last_name="Egzaminator"
    )
    student = create_user("examiner-stale-student@example.com")
    school = create_school("OSK Egzaminator Nieaktualny")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    examiner_membership = create_membership(
        examiner_user, school, {**INSTRUCTOR_WORK_PERMISSIONS, "canManageExams": True}
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    exam = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.PASSED,
        theory_points=70,
        scheduled_at=datetime(2026, 6, 10, 9, 0, tzinfo=UTC),
        examiner=examiner_membership,
        course_scope="Plac manewrowy",
    )
    examiner_membership.status = SchoolStaffMembershipStatus.SUSPENDED
    examiner_membership.save(update_fields=["status"])

    client = authenticated_client(manager)
    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/exams/{exam.uuid}/",
        {
            # A full resubmit, enrollment included,
            # that leaves the examiner unchanged.
            "enrollmentUuid": str(enrollment.uuid),
            "examType": "THEORY",
            "status": "PASSED",
            "theoryPoints": 70,
            "resultNote": "Notatka dodana po zawieszeniu egzaminatora.",
            "examinerUuid": str(examiner_user.uuid),
            "courseScope": "Plac manewrowy",
        },
        format="json",
    )

    assert response.status_code == 200
    exam.refresh_from_db()
    assert exam.examiner_id == examiner_membership.id
    assert exam.result_note == "Notatka dodana po zawieszeniu egzaminatora."


def test_a_signed_internal_exam_sheet_can_not_be_reassigned():
    """The examiner signed the sheet of one student's exam; moving the exam
    to a different student afterwards would put that signature under an
    exam the other student never took."""
    manager = create_user("reassign-signed-manager@example.com")
    signed_student = create_user("reassign-signed-student@example.com")
    other_student = create_user("reassign-signed-other@example.com")
    school = create_school("OSK Podpisany Arkusz")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    signed_enrollment = create_enrollment(
        user=signed_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    other_enrollment = create_enrollment(
        user=other_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    exam = CourseExam.objects.create(
        enrollment=signed_enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.PASSED,
        theory_points=68,
        examiner_signed_at=datetime(2026, 6, 1, 10, 0, tzinfo=UTC),
    )

    client = authenticated_client(manager)
    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/exams/{exam.uuid}/",
        {"enrollmentUuid": str(other_enrollment.uuid)},
        format="json",
    )

    assert response.status_code == 400
    exam.refresh_from_db()
    assert exam.enrollment_id == signed_enrollment.id
    assert not UserNotification.objects.filter(
        user=other_student,
        type=UserNotificationType.EXAM_REASSIGNED,
    ).exists()


def test_school_office_can_not_schedule_an_internal_exam_before_the_course_started():
    """`scheduledAt` carried no rule against the enrollment it
    belongs to, so an internal exam could be filed with a date sitting before
    the course itself even started."""
    manager = create_user("before-start-manager@example.com")
    student = create_user("before-start-student@example.com")
    school = create_school("OSK Przed Startem")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 5, 22),
    )

    client = authenticated_client(manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": "INTERNAL",
            "examinerUuid": str(manager.uuid),
            "examType": "THEORY",
            "status": "PASSED",
            "scheduledAt": "2026-01-12T08:00:00Z",
            "theoryPoints": 70,
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == ["scheduled_before_course_start"]
    assert not CourseExam.objects.filter(enrollment=enrollment).exists()


def test_student_can_not_add_a_word_exam_date_before_the_course_started():
    """The same gap, on the student's own WORD term form."""
    student = create_user("before-start-word-student@example.com")
    school = create_school("OSK WORD Przed Startem")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 5, 22),
    )

    client = authenticated_client(student)
    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/",
        {
            "examType": "PRACTICAL",
            "status": "SCHEDULED",
            "scheduledAt": "2026-01-12T08:00:00Z",
        },
        format="json",
    )

    assert response.status_code == 400
    assert not CourseExam.objects.filter(enrollment=enrollment).exists()


def test_school_office_can_not_schedule_two_exams_for_the_same_student_at_the_same_minute():
    """The same student ended up with three exams at the exact
    same minute, two of them a plain duplicate, because nothing checked one
    exam's `scheduledAt` against another's on the same enrollment."""
    manager = create_user("collision-manager@example.com")
    student = create_user("collision-student@example.com")
    school = create_school("OSK Kolizja Terminow")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=datetime(2026, 6, 10, 9, 0, tzinfo=UTC),
    )

    client = authenticated_client(manager)

    duplicate_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": "INTERNAL",
            "examinerUuid": str(manager.uuid),
            "examType": "THEORY",
            "status": "SCHEDULED",
            "scheduledAt": "2026-06-10T09:00:00Z",
        },
        format="json",
    )
    different_type_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": "INTERNAL",
            "examinerUuid": str(manager.uuid),
            "examType": "PRACTICAL",
            "status": "SCHEDULED",
            "scheduledAt": "2026-06-10T09:00:00Z",
        },
        format="json",
    )

    assert duplicate_response.status_code == 400
    assert duplicate_response.data["codes"] == ["scheduled_at_conflict"]
    assert different_type_response.status_code == 400
    assert different_type_response.data["codes"] == ["scheduled_at_conflict"]
    assert CourseExam.objects.filter(enrollment=enrollment).count() == 1


def test_a_cancelled_exam_does_not_block_a_new_one_at_the_same_minute():
    """A cancelled slot freed the time back up, so re-booking a real exam at
    that exact minute is the expected correction, not a collision."""
    manager = create_user("cancelled-slot-manager@example.com")
    student = create_user("cancelled-slot-student@example.com")
    school = create_school("OSK Odwolany Termin")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.CANCELLED,
        scheduled_at=datetime(2026, 6, 10, 9, 0, tzinfo=UTC),
    )

    client = authenticated_client(manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": "INTERNAL",
            "examinerUuid": str(manager.uuid),
            "examType": "THEORY",
            "status": "SCHEDULED",
            "scheduledAt": "2026-06-10T09:00:00Z",
        },
        format="json",
    )

    assert response.status_code == 201
    assert (
        CourseExam.objects.filter(enrollment=enrollment, status=CourseExamStatus.SCHEDULED).count()
        == 1
    )


def test_editing_an_exam_can_keep_its_own_unchanged_scheduled_at():
    """The conflict check must exclude the exam being edited from itself,
    otherwise a plain resubmit of an unchanged term would collide with
    itself and lock the exam out of unrelated edits."""
    manager = create_user("self-conflict-manager@example.com")
    student = create_user("self-conflict-student@example.com")
    school = create_school("OSK Wlasny Termin")
    manager_membership = create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    exam = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=datetime(2026, 6, 10, 9, 0, tzinfo=UTC),
        examiner=manager_membership,
    )

    client = authenticated_client(manager)
    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/exams/{exam.uuid}/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "resultNote": "Bez zmiany terminu.",
        },
        format="json",
    )

    assert response.status_code == 200
    exam.refresh_from_db()
    assert exam.scheduled_at == datetime(2026, 6, 10, 9, 0, tzinfo=UTC)


def test_a_stale_expected_updated_at_is_rejected_instead_of_silently_overwriting():
    """Two members submit results from the same stale copy: the second is told its copy is
    stale and what the exam now holds, instead of a 200 that overwrites.
    """
    manager = create_user("exam-race-manager@example.com")
    student = create_user("exam-race-student@example.com")
    school = create_school("OSK Wyscig Wynikow")
    manager_membership = create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    exam = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=datetime(2026, 6, 10, 9, 0, tzinfo=UTC),
        examiner=manager_membership,
    )
    stale_expected_updated_at = exam.updated_at.isoformat()

    client = authenticated_client(manager)

    first_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/exams/{exam.uuid}/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "status": CourseExamStatus.PASSED,
            "theoryPoints": 74,
            "expectedUpdatedAt": stale_expected_updated_at,
        },
        format="json",
    )
    assert first_response.status_code == 200
    assert first_response.data["status"] == "PASSED"

    second_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/exams/{exam.uuid}/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "status": CourseExamStatus.FAILED,
            "theoryPoints": 30,
            "expectedUpdatedAt": stale_expected_updated_at,
        },
        format="json",
    )

    assert second_response.status_code == 409
    assert "zdany" in second_response.data["detail"]
    assert "74" in second_response.data["detail"]

    exam.refresh_from_db()
    assert exam.status == CourseExamStatus.PASSED
    assert exam.theory_points == 74


def test_expected_updated_at_survives_the_millisecond_precision_a_js_date_keeps():
    """PostgreSQL keeps microseconds and a JS `Date` milliseconds,
    so a round-tripped `updatedAt` is not a conflict.
    """
    manager = create_user("exam-precision-manager@example.com")
    student = create_user("exam-precision-student@example.com")
    school = create_school("OSK Precyzja Czasu")
    manager_membership = create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    exam = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=datetime(2026, 6, 10, 9, 0, tzinfo=UTC),
        examiner=manager_membership,
    )
    # `.update()` bypasses `auto_now`, the only way to pin a specific
    # sub-millisecond value for this assertion.
    CourseExam.objects.filter(pk=exam.pk).update(
        updated_at=datetime(2026, 6, 1, 10, 0, 0, 123456, tzinfo=UTC)
    )

    client = authenticated_client(manager)
    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/exams/{exam.uuid}/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "status": CourseExamStatus.PASSED,
            "theoryPoints": 74,
            # What `new Date("2026-06-01T10:00:00.123456Z").toISOString()`
            # actually produces: the trailing 456 microseconds are gone.
            "expectedUpdatedAt": "2026-06-01T10:00:00.123Z",
        },
        format="json",
    )

    assert response.status_code == 200
    exam.refresh_from_db()
    assert exam.status == CourseExamStatus.PASSED


def test_a_student_rescheduling_a_word_exam_from_a_stale_copy_gets_a_conflict():
    """The same lost-update gap named for the office panel exists
    on the student's own WORD reschedule endpoint, since both share
    `CourseExamUpdateSerializer` and the same `.patch()` shape."""
    student = create_user("word-reschedule-student@example.com")
    school = create_school("OSK WORD Przelicz")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    exam = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=datetime(2026, 7, 1, 10, 30, tzinfo=UTC),
    )
    stale_expected_updated_at = exam.updated_at.isoformat()

    client = authenticated_client(student)

    first_response = client.patch(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/{exam.uuid}/",
        {
            "scheduledAt": "2026-07-15T09:00:00Z",
            "expectedUpdatedAt": stale_expected_updated_at,
        },
        format="json",
    )
    assert first_response.status_code == 200

    second_response = client.patch(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/{exam.uuid}/",
        {
            "scheduledAt": "2026-07-20T09:00:00Z",
            "expectedUpdatedAt": stale_expected_updated_at,
        },
        format="json",
    )

    assert second_response.status_code == 409
    exam.refresh_from_db()
    assert exam.scheduled_at == datetime(2026, 7, 15, 9, 0, tzinfo=UTC)


def test_student_records_and_corrects_their_own_state_theory_result():
    """The WORD theory result is the learner's to enter; the practical is not."""
    student = create_user("word-theory-result-student@example.com")
    school = create_school("OSK WORD Teoria Wynik")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    client = authenticated_client(student)
    created = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/",
        {"examType": "THEORY", "status": "SCHEDULED", "scheduledAt": "2026-06-01T09:00:00Z"},
        format="json",
    )
    assert created.status_code == 201
    url = f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/{created.data['uuid']}/"

    failed = client.patch(
        url,
        {
            "examType": "THEORY",
            "status": "FAILED",
            "expectedUpdatedAt": created.data["updatedAt"],
        },
        format="json",
    )
    assert failed.status_code == 200
    assert failed.data["status"] == CourseExamStatus.FAILED

    corrected = client.patch(url, {"examType": "THEORY", "status": "PASSED"}, format="json")
    assert corrected.status_code == 200
    assert CourseExam.objects.get(uuid=created.data["uuid"]).status == CourseExamStatus.PASSED


def _exam_term_setup(slug):
    manager = create_user(f"{slug}-manager@example.com")
    student = create_user(f"{slug}-student@example.com")
    school = create_school(f"OSK {slug}")
    manager_membership = create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    return manager_membership, enrollment


def test_an_exam_is_not_saved_without_a_term():
    manager_membership, enrollment = _exam_term_setup("term-required")
    school = enrollment.school
    office = authenticated_client(manager_membership.user)
    exams_url = f"/api/v1/schools/memberships/{school.uuid}/exams/"
    internal_exam = {
        "enrollmentUuid": str(enrollment.uuid),
        "examKind": "INTERNAL",
        "examType": "THEORY",
        "status": "SCHEDULED",
        "examinerUuid": str(manager_membership.user.uuid),
    }

    missing = office.post(exams_url, internal_exam, format="json")
    cleared = office.post(exams_url, {**internal_exam, "scheduledAt": None}, format="json")
    word_term = authenticated_client(enrollment.user).post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/",
        {"examType": "PRACTICAL", "status": "SCHEDULED"},
        format="json",
    )

    for response in (missing, cleared, word_term):
        assert response.status_code == 400
        assert response.data["scheduledAt"] == ["Podaj termin egzaminu."]
    assert not CourseExam.objects.filter(enrollment=enrollment).exists()

    term = datetime(2026, 6, 10, 9, 0, tzinfo=UTC)
    exam = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=term,
        examiner=manager_membership,
    )
    saved_without_term = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.SCHEDULED,
        examiner=manager_membership,
    )

    clearing = office.patch(f"{exams_url}{exam.uuid}/", {"scheduledAt": None}, format="json")
    editing_without_term = office.patch(
        f"{exams_url}{saved_without_term.uuid}/", {"resultNote": "Notatka"}, format="json"
    )
    completing = office.patch(
        f"{exams_url}{saved_without_term.uuid}/",
        {"enrollmentUuid": str(enrollment.uuid), "scheduledAt": "2026-06-11T09:00:00Z"},
        format="json",
    )

    assert clearing.status_code == 400
    assert clearing.data["scheduledAt"] == ["Podaj termin egzaminu."]
    assert editing_without_term.status_code == 400
    assert editing_without_term.data["scheduledAt"] == ["Podaj termin egzaminu."]
    assert completing.status_code == 200
    exam.refresh_from_db()
    assert exam.scheduled_at == term


def test_an_internal_exam_is_not_saved_without_an_examiner():
    manager_membership, enrollment = _exam_term_setup("examiner-required")
    school = enrollment.school
    office = authenticated_client(manager_membership.user)
    exams_url = f"/api/v1/schools/memberships/{school.uuid}/exams/"
    internal_exam = {
        "enrollmentUuid": str(enrollment.uuid),
        "examKind": "INTERNAL",
        "examType": "THEORY",
        "status": "SCHEDULED",
        "scheduledAt": "2026-06-10T09:00:00Z",
    }

    missing = office.post(exams_url, internal_exam, format="json")
    cleared = office.post(exams_url, {**internal_exam, "examinerUuid": None}, format="json")

    for response in (missing, cleared):
        assert response.status_code == 400
        assert response.data["examinerUuid"] == ["Wybierz egzaminatora."]
    assert not CourseExam.objects.filter(enrollment=enrollment).exists()

    exam = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=datetime(2026, 6, 10, 9, 0, tzinfo=UTC),
        examiner=manager_membership,
    )
    saved_without_examiner = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=datetime(2026, 6, 11, 9, 0, tzinfo=UTC),
    )

    clearing = office.patch(f"{exams_url}{exam.uuid}/", {"examinerUuid": None}, format="json")
    editing_without_examiner = office.patch(
        f"{exams_url}{saved_without_examiner.uuid}/", {"resultNote": "Notatka"}, format="json"
    )

    for response in (clearing, editing_without_examiner):
        assert response.status_code == 400
        assert response.data["examinerUuid"] == ["Wybierz egzaminatora."]
    exam.refresh_from_db()
    assert exam.examiner_id == manager_membership.id


def test_a_closed_course_takes_no_new_exam():
    manager = create_user("exam-closed-manager@example.com")
    school = create_school("OSK Egzamin Zamkniety")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=create_user("exam-closed-student@example.com"),
        school=school,
        started_at=date(2026, 1, 10),
    )
    enrollment.closed_at = timezone.now()
    enrollment.save(update_fields=["closed_at"])

    response = authenticated_client(manager).post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": "INTERNAL",
            "examinerUuid": str(manager.uuid),
            "examType": "THEORY",
            "status": "SCHEDULED",
            "scheduledAt": "2026-06-10T09:00:00Z",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "course_closed" in str(response.data["codes"])
    assert not CourseExam.objects.filter(enrollment=enrollment).exists()


def test_an_exam_of_a_closed_course_takes_no_result():
    manager = create_user("exam-closed-result-manager@example.com")
    school = create_school("OSK Wynik Po Zamknieciu")
    membership = create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=create_user("exam-closed-result-student@example.com"),
        school=school,
        started_at=date(2026, 1, 10),
    )
    exam = CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.THEORY,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=datetime(2026, 1, 20, 9, 0, tzinfo=UTC),
        examiner=membership,
    )
    enrollment.closed_at = timezone.now()
    enrollment.save(update_fields=["closed_at"])

    response = authenticated_client(manager).patch(
        f"/api/v1/schools/memberships/{school.uuid}/exams/{exam.uuid}/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "status": CourseExamStatus.PASSED,
            "theoryPoints": 70,
        },
        format="json",
    )

    assert response.status_code == 400
    assert "course_closed" in str(response.data["codes"])
    exam.refresh_from_db()
    assert exam.status == CourseExamStatus.SCHEDULED
    assert exam.theory_points is None


@pytest.mark.parametrize("closed_side", ["source", "target"])
def test_an_exam_does_not_move_off_or_onto_a_closed_course(closed_side):
    manager = create_user(f"exam-move-{closed_side}-manager@example.com")
    school = create_school(f"OSK Przeniesienie {closed_side}")
    membership = create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    source, target = (
        create_enrollment(
            user=create_user(f"exam-move-{closed_side}-{role}@example.com"),
            school=school,
            started_at=date(2026, 1, 10),
        )
        for role in ("source", "target")
    )
    exam = CourseExam.objects.create(
        enrollment=source,
        school=school,
        kind=CourseExamKind.INTERNAL,
        type=CourseExamType.PRACTICAL,
        status=CourseExamStatus.SCHEDULED,
        scheduled_at=datetime(2026, 2, 3, 9, 0, tzinfo=UTC),
        examiner=membership,
    )
    closed = source if closed_side == "source" else target
    closed.closed_at = timezone.now()
    closed.save(update_fields=["closed_at"])

    response = authenticated_client(manager).patch(
        f"/api/v1/schools/memberships/{school.uuid}/exams/{exam.uuid}/",
        {"enrollmentUuid": str(target.uuid)},
        format="json",
    )

    assert response.status_code == 400
    assert "course_closed" in str(response.data["codes"])
    exam.refresh_from_db()
    assert exam.enrollment_id == source.id


def test_a_student_can_not_record_a_word_theory_result_before_its_term():
    """The interface hides the form before the term; the server refuses the same, on every path."""
    student = create_user("word-theory-early-student@example.com")
    school = create_school("OSK WORD Teoria Przed Terminem")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    client = authenticated_client(student)
    exams_url = f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/"
    term = (timezone.now() + timedelta(days=5)).isoformat()

    early = client.post(
        exams_url,
        {"examType": "THEORY", "status": "PASSED", "theoryPoints": 72, "scheduledAt": term},
        format="json",
    )
    assert early.status_code == 400
    assert early.data["codes"] == {"scheduledAt": ["result_before_term"]}
    assert "po terminie" in str(early.data)
    assert not CourseExam.objects.filter(enrollment=enrollment).exists()

    planned = client.post(
        exams_url,
        {"examType": "THEORY", "status": "SCHEDULED", "scheduledAt": term},
        format="json",
    )
    assert planned.status_code == 201
    assert planned.data["canRecordResult"] is False
    url = f"{exams_url}{planned.data['uuid']}/"
    for result in ({"status": "FAILED"}, {"theoryPoints": 60}):
        refused = client.patch(url, {"examType": "THEORY", **result}, format="json")
        assert refused.status_code == 400
        assert refused.data["codes"] == {"scheduledAt": ["result_before_term"]}

    exam = CourseExam.objects.get(uuid=planned.data["uuid"])
    assert exam.status == CourseExamStatus.SCHEDULED
    assert exam.theory_points is None


def test_a_word_theory_exam_past_its_term_says_a_result_can_be_recorded():
    student = create_user("word-theory-past-student@example.com")
    school = create_school("OSK WORD Teoria Po Terminie")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    client = authenticated_client(student)
    created = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/",
        {"examType": "THEORY", "status": "SCHEDULED", "scheduledAt": "2026-06-01T09:00:00Z"},
        format="json",
    )

    assert created.status_code == 201
    assert created.data["canRecordResult"] is True


def test_a_student_can_not_record_a_result_on_a_cancelled_word_exam():
    student = create_user("word-theory-cancelled-student@example.com")
    school = create_school("OSK WORD Teoria Odwolana")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    client = authenticated_client(student)
    exams_url = f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/"
    created = client.post(
        exams_url,
        {"examType": "THEORY", "status": "SCHEDULED", "scheduledAt": "2026-06-01T09:00:00Z"},
        format="json",
    )
    exam = CourseExam.objects.get(uuid=created.data["uuid"])
    exam.status = CourseExamStatus.CANCELLED
    exam.save(update_fields=["status"])

    listed = client.get(exams_url)
    assert listed.data[0]["canRecordResult"] is False

    refused = client.patch(
        f"{exams_url}{exam.uuid}/",
        {"examType": "THEORY", "status": "PASSED", "theoryPoints": 70},
        format="json",
    )

    assert refused.status_code == 400
    assert refused.data["codes"] == ["exam_cancelled"]
    exam.refresh_from_db()
    assert exam.status == CourseExamStatus.CANCELLED
    assert exam.theory_points is None
