import pytest

from apps.schools.models import (
    DrivingLessonStatus,
)
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_lesson_fixture,
    create_membership,
    create_user,
    get_past_lesson_start,
)

pytestmark = pytest.mark.django_db


def test_school_lesson_can_be_cancelled_by_manager():
    student, _instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-cancel-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)

    client = authenticated_client(manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/cancel/",
        {"reason": "Instruktor jest niedostępny."},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["status"] == "cancelled"
    lesson.refresh_from_db()
    enrollment.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.CANCELLED
    assert lesson.cancellation_reason == "Instruktor jest niedostępny."
    assert lesson.cancelled_by == manager
    assert enrollment.next_lesson_at is None
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.LESSON_CANCELLED,
    ).exists()


def test_school_lesson_completion_updates_enrollment_progress():
    student, _instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture(
        starts_at=get_past_lesson_start()
    )
    manager = create_user("lesson-complete-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    client = authenticated_client(manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/complete/",
        {"completionNote": "Kursant ćwiczył parkowanie i wymaga jeszcze pracy nad lusterkami."},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["status"] == "completed"
    assert (
        response.data["completionNote"]
        == "Kursant ćwiczył parkowanie i wymaga jeszcze pracy nad lusterkami."
    )
    lesson.refresh_from_db()
    enrollment.refresh_from_db()
    assert lesson.status == "COMPLETED"
    assert lesson.completed_at is not None
    assert lesson.completed_by == manager
    assert enrollment.practice_done == 7
    assert enrollment.last_lesson_at == lesson.starts_at
    assert enrollment.next_lesson_at is None
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.SYSTEM,
    ).exists()


def test_school_lesson_completion_does_not_cap_practice_done_at_the_plan():
    """QA-DATA-007: a course above 100% of its plan (roster import, demo
    data) must keep growing past `practice_required`, not lose the hours
    completed above the ceiling."""
    student, _instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture(
        starts_at=get_past_lesson_start()
    )
    enrollment.practice_done = enrollment.practice_required
    enrollment.save(update_fields=["practice_done"])
    manager = create_user("lesson-complete-over-plan-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    client = authenticated_client(manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/complete/",
        {"completionNote": "Jazda ponad plan kursu."},
        format="json",
    )

    assert response.status_code == 200
    enrollment.refresh_from_db()
    assert enrollment.practice_done == enrollment.practice_required + lesson.practice_units


def test_school_lesson_can_be_marked_as_no_show_by_manager():
    student, _instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture(
        starts_at=get_past_lesson_start()
    )
    manager = create_user("lesson-noshow-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    client = authenticated_client(manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/no-show/",
        {"note": "Kursant nie pojawił się na miejscu startu."},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["status"] == "no_show"
    assert response.data["noShowNote"] == "Kursant nie pojawił się na miejscu startu."
    assert response.data["noShowMarkedAt"] is not None
    lesson.refresh_from_db()
    enrollment.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.NO_SHOW
    assert lesson.no_show_marked_by == manager
    assert lesson.no_show_note == "Kursant nie pojawił się na miejscu startu."
    assert lesson.no_show_marked_at is not None
    assert enrollment.practice_done == 5
    assert enrollment.next_lesson_at is None
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.SYSTEM,
        title="Oznaczono nieobecność na jeździe",
    ).exists()


def test_no_show_lesson_cannot_be_completed_later():
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-noshow-complete-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    lesson.status = DrivingLessonStatus.NO_SHOW
    lesson.no_show_marked_by = instructor_user
    lesson.save(update_fields=["status", "no_show_marked_by", "updated_at"])

    client = authenticated_client(manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/complete/",
        {},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["nonFieldErrors"][0] == "Nieobecności nie można oznaczyć jako zakończonej."


def test_school_lesson_cannot_be_completed_before_it_starts():
    """QA-WEB-011: `complete` only checked status, never time, so a lesson
    booked for tomorrow could be recorded as completed today, crediting the
    student practice hours for a drive that had not happened yet."""
    student, _instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-complete-early-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    client = authenticated_client(manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/complete/",
        {"completionNote": "Próba zamknięcia z wyprzedzeniem."},
        format="json",
    )

    assert response.status_code == 400
    assert (
        response.data["nonFieldErrors"][0] == "Można zakończyć tylko lekcję, która się już zaczęła."
    )
    lesson.refresh_from_db()
    enrollment.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.SCHEDULED
    assert lesson.completed_at is None
    assert enrollment.practice_done == 5
    assert not UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.SYSTEM,
    ).exists()


def test_school_lesson_cannot_be_marked_no_show_before_it_starts():
    """QA-WEB-011: matching gap in `no-show`, reproduced independently of
    `complete` because it is a separate service function with its own check."""
    student, _instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-noshow-early-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    client = authenticated_client(manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/no-show/",
        {"note": "Próba zamknięcia z wyprzedzeniem."},
        format="json",
    )

    assert response.status_code == 400
    assert (
        response.data["nonFieldErrors"][0]
        == "Nieobecność można oznaczyć tylko dla lekcji, która się już zaczęła."
    )
    lesson.refresh_from_db()
    enrollment.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.SCHEDULED
    assert lesson.no_show_marked_at is None


def test_instructor_closes_their_own_lesson_without_manage_permission():
    """Closing a lesson is the instructor's own job.

    Four sources say so: the settlements tab is documented for instructors
    (docs/features/school-lessons.md), the web panel shows it to
    canTeachLessons, `can_complete_driving_lesson` allows the lesson's own
    instructor, and the serializer therefore answers canComplete=true. The route
    used to demand `lessons:manage`, which the instructor preset does not carry -
    so the panel rendered a button that answered 403.
    """
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture(
        starts_at=get_past_lesson_start()
    )

    client = authenticated_client(instructor_user)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/complete/",
        {"completionNote": "Parkowanie równoległe do powtórki."},
        format="json",
    )

    assert response.status_code == 200
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.COMPLETED
    assert lesson.completed_by == instructor_user


def test_instructor_marks_a_no_show_on_their_own_lesson():
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture(
        starts_at=get_past_lesson_start()
    )

    client = authenticated_client(instructor_user)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/no-show/",
        {"note": "Kursant nie odbierał telefonu."},
        format="json",
    )

    assert response.status_code == 200
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.NO_SHOW
    assert lesson.no_show_marked_by == instructor_user


def test_instructor_cannot_close_a_lesson_taught_by_somebody_else():
    """The relaxed route gate is not a free pass: the per-object check in
    `complete_school_driving_lesson` still narrows a teach-only member to the
    lessons they actually teach."""
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    other_instructor = create_user("lesson-other-instructor@example.com")
    create_membership(
        other_instructor,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        # Reaches the lesson, so the refusal comes from "not your lesson"
        # rather than from the row being outside their scope.
        data_scope=SchoolStaffDataScope.SCHOOL,
    )

    client = authenticated_client(other_instructor)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/complete/",
        {},
        format="json",
    )

    assert response.status_code == 403
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.SCHEDULED


def test_clerk_who_only_reads_lessons_cannot_close_one():
    """`canViewLessons` reads the timetable; it does not close lessons. The
    route gate is coarse on purpose, so this case is what proves the per-object
    check is the one doing the work."""
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    clerk = create_user("lesson-clerk@example.com")
    # School-wide scope on purpose: the subject is the missing *permission* to
    # close a lesson, so the clerk has to be able to reach the lesson at all.
    # Without it the request would 404 on scope and never exercise the
    # per-object check this test exists to prove.
    create_membership(
        clerk,
        school,
        {**EMPTY_WORK_PERMISSIONS, "canViewLessons": True},
        data_scope=SchoolStaffDataScope.SCHOOL,
    )

    client = authenticated_client(clerk)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/no-show/",
        {},
        format="json",
    )

    assert response.status_code == 403
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.SCHEDULED


def test_membership_without_lesson_view_permission_cannot_close_a_lesson():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    outsider = create_user("lesson-outsider@example.com")
    create_membership(
        outsider,
        school,
        {**EMPTY_WORK_PERMISSIONS, "canViewStaff": True},
    )

    client = authenticated_client(outsider)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/complete/",
        {},
        format="json",
    )

    assert response.status_code == 403
