from datetime import date

import pytest

from apps.schools.models import (
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CourseRequirementStatus,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.users.models import UserNotification, UserNotificationPreferences, UserNotificationType
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


def test_school_course_exams_can_be_managed_and_sync_readiness():
    manager = create_user("exam-manager@example.com")
    student = create_user("exam-student@example.com", first_name="Jan", last_name="Egzamin")
    school = create_school("OSK Egzaminy")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    enrollment = CourseEnrollment.objects.create(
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


def test_a_student_who_turned_off_exam_reminders_gets_no_exam_notification():
    """QA-MAIL-003: the switch has to gate the notification it names."""
    manager = create_user("exam-reminders-manager@example.com")
    student = create_user("exam-reminders-student@example.com")
    UserNotificationPreferences.objects.create(user=student, exam_reminders=False)
    school = create_school("OSK Bez Przypomnien")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    enrollment = CourseEnrollment.objects.create(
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


def test_school_staff_can_not_manage_state_exams():
    manager = create_user("word-school-manager@example.com")
    student = create_user("word-school-student@example.com")
    school = create_school("OSK Bez WORD")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    enrollment = CourseEnrollment.objects.create(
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
    )
    update_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/exams/{exam.uuid}/",
        {"status": CourseExamStatus.CANCELLED},
        format="json",
    )

    assert create_response.status_code == 400
    assert update_response.status_code == 400
    assert (
        CourseExam.objects.filter(
            enrollment=enrollment,
            kind=CourseExamKind.STATE,
        ).count()
        == 1
    )
    exam.refresh_from_db()
    assert exam.status == CourseExamStatus.SCHEDULED


def test_student_can_add_state_exam_date_to_own_course():
    student = create_user("word-student@example.com")
    school = create_school("OSK WORD")
    enrollment = CourseEnrollment.objects.create(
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
        },
        format="json",
    )

    assert forbidden_response.status_code == 400


def test_student_can_add_state_practical_exam_date_with_explicit_null_result_fields():
    """QA-WEB-060: a client that always serializes its optional result fields
    (null instead of omitting the key) must not trip the admin-only guard that
    is meant for a real result. This is exactly what the web client used to
    send for a student's own WORD practical term, which made the create call
    fail with an error about a panel the student cannot reach."""
    student = create_user("word-null-result-student@example.com")
    school = create_school("OSK WORD Null")
    enrollment = CourseEnrollment.objects.create(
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
    """QA-WEB-060: `CourseExamUpdateSerializer.validate()` defaults
    `practicePassed` from the exam's current stored value before delegating to
    the shared guard, so once a result exists on the row (set outside this
    API, per docs/features/exams.md:109-111) an unrelated edit must not read
    that default as "a result was just submitted" and lock the exam out of
    every further edit."""
    student = create_user("word-existing-result-student@example.com")
    school = create_school("OSK WORD Existing Result")
    enrollment = CourseEnrollment.objects.create(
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
    """QA-WEB-060: treating an explicit `practicePassed: null` as "no value"
    must not become a way to blank out a result that is already stored. A
    request that would actually change the stored result, including changing
    it to null, still needs the admin-only guard."""
    student = create_user("word-erase-attempt-student@example.com")
    school = create_school("OSK WORD Erase Attempt")
    enrollment = CourseEnrollment.objects.create(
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
    )

    client = authenticated_client(student)

    response = client.patch(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/{exam.uuid}/",
        {"status": "SCHEDULED", "practicePassed": None},
        format="json",
    )

    assert response.status_code == 400
    exam.refresh_from_db()
    assert exam.status == CourseExamStatus.FAILED
    assert exam.practice_passed is False


def test_practical_exam_attempts_summary_uses_state_practical_results_only():
    manager = create_user("attempt-manager@example.com")
    student = create_user("attempt-student@example.com", first_name="Anna", last_name="WORD")
    school = create_school("OSK Zdawalnosc")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    enrollment = CourseEnrollment.objects.create(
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
        "passRate": 50,
        "totalAttempts": 3,
        "countedAttempts": 2,
        "passedAttempts": 1,
        "failedAttempts": 1,
        "scheduledAttempts": 1,
        "cancelledAttempts": 0,
    }
    assert response.data["items"][0]["examKind"] == CourseExamKind.STATE
    assert response.data["items"][0]["examType"] == CourseExamType.PRACTICAL


def test_state_practical_exam_result_can_not_be_set_through_school_or_student_api():
    manager = create_user("word-result-manager@example.com")
    student = create_user("word-result-student@example.com")
    school = create_school("OSK Wynik WORD")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    enrollment = CourseEnrollment.objects.create(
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
        },
        format="json",
    )

    client.force_authenticate(user=student)
    student_response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/",
        {
            "examType": CourseExamType.PRACTICAL,
            "status": CourseExamStatus.FAILED,
        },
        format="json",
    )

    assert school_response.status_code == 400
    assert student_response.status_code == 400
    assert CourseExam.objects.filter(enrollment=enrollment).count() == 0


def test_student_cannot_add_exam_to_inactive_own_enrollment():
    student = create_user("exam-inactive-own-student@example.com")
    school = create_school("OSK Nieaktywny Student")
    inactive_enrollment = CourseEnrollment.objects.create(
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
    """L26-EGZ-01: `exams:view` sits in the instructor preset.

    The scope itself is shared with the roster (L26-KUR-01), but nothing pinned it
    on this route, and an exam row names the student and their category. Without
    this test the school-wide list comes back the moment the shared selector is
    bypassed by a caller building its own queryset.
    """
    school = create_school("OSK Zakres egzaminów")
    instructor = create_membership(
        create_user("exam-scope-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
    )
    mine = CourseEnrollment.objects.create(
        user=create_user("exam-scope-mine@example.com", first_name="Moja", last_name="Kursantka"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        assigned_instructor=instructor,
    )
    theirs = CourseEnrollment.objects.create(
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
    """The published number and the named rows are different data.

    Zdawalność is what the starosta publishes and this product already shows it in
    public search, so narrowing it per reader would make the school's own panel
    disagree with its listing. Each attempt row names a student, so those follow
    the roster scope.
    """
    school = create_school("OSK Zdawalność")
    # The instructor preset alone cannot open this route: reading the pass
    # rate is the quality module's key, not the exam module's.
    instructor = create_membership(
        create_user("rate-scope-instructor@example.com"),
        school,
        {**INSTRUCTOR_WORK_PERMISSIONS, "canViewReviews": True},
    )
    mine = CourseEnrollment.objects.create(
        user=create_user("rate-mine@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        assigned_instructor=instructor,
    )
    theirs = CourseEnrollment.objects.create(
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
    assert response.data["summary"]["passRate"] == 100
