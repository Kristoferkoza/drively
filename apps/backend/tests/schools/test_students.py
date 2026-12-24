from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseClosureReason,
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseExam,
    CourseInstructorAssignmentHistory,
    CoursePayment,
    DrivingLessonStatus,
    DrivingLessonTopic,
    InstructorAssignmentProposal,
    InstructorAssignmentProposalStatus,
    TheoryAttendance,
    TheoryAttendanceStatus,
    TheorySession,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    OWNER_WORK_PERMISSIONS,
)
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    get_category,
)

pytestmark = pytest.mark.django_db


def test_school_students_list_returns_enrollments_with_progress_and_payment():
    manager = create_user("students-manager@example.com")
    student = create_user(
        "students-course@example.com",
        first_name="Lena",
        last_name="Kursantka",
        phone="+48 500 100 200",
    )
    school = create_school("OSK Kursanci")
    category = get_category("B")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        instructor_name="Adam Instruktor",
        instructor_phone="+48 111 222 333",
        started_at=date(2026, 1, 10),
        theory_done=12,
        # Cat. B's 30h theory total is 26h of lectures + 4h of
        # first aid (§ 9 ust. 1 pkt 1), not 30h plus a separate 6h block.
        theory_required=26,
        first_aid_done=3,
        first_aid_required=4,
        practice_done=8,
        practice_required=30,
        total_price=320000,
    )
    CoursePayment.objects.create(
        user=student,
        enrollment=enrollment,
        amount=320000,
        provider_reference="DEMO-STUDENT-LIST",
        status="SUCCEEDED",
        paid_at=timezone.now(),
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        category=category,
        status=DrivingLessonStatus.COMPLETED,
        starts_at=timezone.now() - timedelta(days=1),
        ends_at=timezone.now() - timedelta(days=1, minutes=-90),
    )

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/students/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    item = response.data["items"][0]
    assert item["uuid"] == str(enrollment.uuid)
    assert item["fullName"] == "Lena Kursantka"
    assert item["phoneNumber"] == "+48 500 100 200"
    assert item["instructor"] == {
        "uuid": None,
        "name": "Adam Instruktor",
        "phone": "+48 111 222 333",
        "assigned": True,
        "assignedAt": None,
        "preferred": {"uuid": None, "name": "", "selected": False},
        "assignmentNote": "",
        "isViewer": False,
    }
    assert item["progress"]["practice"] == {"done": 8, "required": 30}
    assert item["payment"]["status"] == "PAID"
    assert item["lessons"]["completed"] == 1


def test_school_students_list_reports_attendance_hours_not_the_dead_counter():
    """theory_done stopped being written when theory attendance shipped
    the attendance register, so the roster must read the register, not a
    counter that never moves."""
    manager = create_user("students-register-manager@example.com")
    student = create_user(
        "students-register-course@example.com",
        first_name="Ola",
        last_name="Rejestrowa",
    )
    school = create_school("OSK Kursanci Rejestr")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        theory_done=0,
        theory_required=30,
    )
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

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/students/")

    assert response.status_code == 200
    item = response.data["items"][0]
    assert item["progress"]["theory"] == {"done": 2, "required": 30}


def test_school_students_list_supports_filters_and_pagination():
    manager = create_user("students-filter-manager@example.com")
    first_student = create_user(
        "students-filter-first@example.com",
        first_name="Anna",
        last_name="Nowak",
    )
    second_student = create_user(
        "students-filter-second@example.com",
        first_name="Piotr",
        last_name="Kowalski",
    )
    school = create_school("OSK Filtry Kursantów")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    first_enrollment = create_enrollment(
        user=first_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        instructor_name="",
        started_at=date(2026, 1, 10),
    )
    second_enrollment = create_enrollment(
        user=second_student,
        school=school,
        category="A",
        course_label="Motocyklowy",
        status="SUSPENDED",
        instructor_name="Adam Instruktor",
        started_at=date(2026, 2, 1),
    )
    CoursePayment.objects.create(
        user=second_student,
        enrollment=second_enrollment,
        amount=450000,
        provider_reference="DEMO-STUDENT-FILTER",
        status="FAILED",
    )

    client = authenticated_client(manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/students/",
        {
            "search": "anna",
            "status": "ACTIVE",
            "category": "B",
            "instructor": "unassigned",
            "paymentStatus": "MISSING",
            "limit": 1,
            "offset": 0,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(first_enrollment.uuid)


def test_school_register_orders_two_courses_of_one_learner_like_the_dialog():
    """Two active courses of one learner tie on name, e-mail and category, so every sort ends on
    the newer course first, or rows swap, repeat or vanish across pages.
    """
    manager = create_user("register-tie-manager@example.com")
    school = create_school("OSK Dwa Kursy Jednej Osoby")
    get_category("B")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    student = create_user(
        "register-tie-student@example.com",
        first_name="Anna",
        last_name="Nowak",
    )
    # Oldest inserted first, so insertion order is not what the assertion reads.
    for started_at in (date(2025, 3, 4), date(2026, 2, 14)):
        create_enrollment(
            user=student,
            school=school,
            category="B",
            course_label="Standardowy",
            status="ACTIVE",
            started_at=started_at,
        )

    client = authenticated_client(manager)

    # The four sorts that leave these two rows otherwise indistinguishable; the
    # date sorts separate them by creation time and answer a different question.
    for sort_by in ("name-asc", "name-desc", "next-lesson", "practice-desc"):
        response = client.get(
            f"/api/v1/schools/memberships/{school.uuid}/students/",
            {"sortBy": sort_by},
        )

        assert response.status_code == 200
        assert [item["startedAt"] for item in response.json()["items"]] == [
            "2026-02-14",
            "2025-03-04",
        ], sort_by


def test_school_waiting_instructor_list_returns_queue_context():
    manager = create_user("students-waiting-manager@example.com")
    student = create_user(
        "students-waiting-student@example.com",
        first_name="Kinga",
        last_name="Czeka",
        phone="+48 500 222 333",
    )
    assigned_student = create_user("students-waiting-assigned@example.com")
    instructor_user = create_user(
        "students-waiting-instructor@example.com",
        first_name="Adam",
        last_name="Instruktor",
    )
    school = create_school("OSK Kolejka Instruktora")
    preferred_instructor = create_membership(
        create_user(
            "marta.preferowana@example.com",
            first_name="Marta",
            last_name="Preferowana",
        ),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    proposed_instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    waiting_enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        preferred_instructor=preferred_instructor,
        started_at=date(2026, 1, 10),
        total_price=320000,
    )
    create_enrollment(
        user=assigned_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        instructor_name="Przypisany Instruktor",
        started_at=date(2026, 1, 11),
    )
    CourseDocument.objects.create(
        enrollment=waiting_enrollment,
        type=CourseDocumentType.PKK,
        status=CourseDocumentStatus.ACCEPTED,
    )
    InstructorAssignmentProposal.objects.create(
        enrollment=waiting_enrollment,
        school=school,
        proposed_instructor=proposed_instructor,
        previous_preferred_instructor=preferred_instructor,
        status=InstructorAssignmentProposalStatus.PENDING,
        reason="LONG_WAIT",
        expires_at=timezone.now() + timedelta(days=2),
        created_by=manager,
    )

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/students/waiting-instructor/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    item = response.data["items"][0]
    assert item["uuid"] == str(waiting_enrollment.uuid)
    assert item["fullName"] == "Kinga Czeka"
    assert item["preferredInstructorName"] == "Marta Preferowana"
    assert (
        item["waitingForLabel"] == "Oczekuje na przypisanie, wskazany instruktor: Marta Preferowana"
    )
    assert item["waitingDays"] >= 0
    assert item["waitEstimate"]["level"] == "VERY_LONG"
    assert item["waitEstimate"]["label"] == "Bardzo długie oczekiwanie"
    assert item["waitEstimate"]["queuePosition"] == 1
    assert item["waitEstimate"]["waitingStudentsCount"] == 1
    assert item["waitEstimate"]["instructorActiveStudentsCount"] == 0
    assert item["formalities"] == {
        "status": "MISSING_DOCUMENTS",
        "label": "Braki formalne",
        "missingCount": 1,
        "acceptedCount": 1,
        "requiredCount": 2,
    }
    assert item["activeProposal"]["proposedInstructorName"] == "Adam Instruktor"
    assert item["actionHint"] == "Poczekaj na decyzję kursanta albo anuluj propozycję."


def test_school_preferred_instructor_queue_returns_only_matching_students():
    manager = create_user("students-preferred-queue-manager@example.com")
    first_student = create_user(
        "students-preferred-queue-first@example.com",
        first_name="Alicja",
        last_name="Pierwsza",
    )
    second_student = create_user(
        "students-preferred-queue-second@example.com",
        first_name="Bartek",
        last_name="Drugi",
    )
    other_student = create_user("students-preferred-queue-other@example.com")
    assigned_student = create_user("students-preferred-queue-assigned@example.com")
    school = create_school("OSK Kolejka Preferowanego")
    preferred_instructor = create_membership(
        create_user(
            "students-preferred-queue-marta@example.com",
            first_name="Marta",
            last_name="Preferowana",
        ),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    other_instructor = create_membership(
        create_user(
            "students-preferred-queue-adam@example.com",
            first_name="Adam",
            last_name="Inny",
        ),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    assigned_instructor = create_membership(
        create_user("students-preferred-queue-staff@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    first_enrollment = create_enrollment(
        user=first_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        preferred_instructor=preferred_instructor,
        started_at=date(2026, 1, 5),
    )
    second_enrollment = create_enrollment(
        user=second_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        preferred_instructor=preferred_instructor,
        started_at=date(2026, 1, 10),
    )
    create_enrollment(
        user=other_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        preferred_instructor=other_instructor,
        started_at=date(2026, 1, 1),
    )
    create_enrollment(
        user=assigned_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        preferred_instructor=preferred_instructor,
        assigned_instructor=assigned_instructor,
        instructor_name="Przypisany Instruktor",
        started_at=date(2026, 1, 2),
    )

    client = authenticated_client(manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/students/"
        f"preferred-instructors/{preferred_instructor.user.uuid}/queue/"
    )

    assert response.status_code == 200
    assert response.data["instructor"] == {
        "uuid": str(preferred_instructor.user.uuid),
        "name": "Marta Preferowana",
        "categories": ["B"],
        "isActive": True,
    }
    assert response.data["totalCount"] == 2
    assert [item["uuid"] for item in response.data["items"]] == [
        str(first_enrollment.uuid),
        str(second_enrollment.uuid),
    ]
    assert response.data["items"][0]["preferredInstructorUuid"] == str(
        preferred_instructor.user.uuid
    )
    assert response.data["items"][0]["waitEstimate"]["queuePosition"] == 1
    assert response.data["items"][1]["waitEstimate"]["queuePosition"] == 2


def test_school_student_detail_returns_recent_lessons():
    manager = create_user("students-detail-manager@example.com")
    student = create_user("students-detail@example.com")
    school = create_school("OSK Szczegóły Kursanta")
    category = get_category("B")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    lesson = create_driving_lesson(
        enrollment=enrollment,
        school=school,
        category=category,
        status=DrivingLessonStatus.COMPLETED,
        topic=DrivingLessonTopic.PARKING,
        start_location="WORD Warszawa Bemowo",
        start_location_note="Spotkanie przy wejściu do budynku głównego.",
        completion_note="Powtórzyć parkowanie równoległe na kolejnej jeździe.",
        completed_by=manager,
        completed_at=timezone.now(),
        starts_at=timezone.now() + timedelta(days=1),
        ends_at=timezone.now() + timedelta(days=1, minutes=90),
    )

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/")

    assert response.status_code == 200
    assert response.data["uuid"] == str(enrollment.uuid)
    assert response.data["recentLessons"][0]["uuid"] == str(lesson.uuid)
    assert response.data["recentLessons"][0]["topic"] == DrivingLessonTopic.PARKING
    assert response.data["recentLessons"][0]["topicLabel"] == "Parkowanie"
    assert response.data["recentLessons"][0]["startLocation"] == "WORD Warszawa Bemowo"
    assert (
        response.data["recentLessons"][0]["startLocationNote"]
        == "Spotkanie przy wejściu do budynku głównego."
    )
    assert (
        response.data["recentLessons"][0]["completionNote"]
        == "Powtórzyć parkowanie równoległe na kolejnej jeździe."
    )
    assert response.data["recentLessons"][0]["completedByName"] == manager.email
    assert response.data["waitEstimate"]["level"] == "UNKNOWN"
    assert response.data["waitEstimate"]["label"] == "Do decyzji biura"


def test_school_student_detail_returns_practice_balance():
    manager = create_user("students-balance-manager@example.com")
    student = create_user("students-balance-student@example.com")
    school = create_school("OSK Saldo Kursanta")
    category = get_category("B")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=8,
        practice_required=30,
    )
    starts_at = timezone.now() + timedelta(days=2)
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        category=category,
        starts_at=starts_at,
        practice_units=2,
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        category=category,
        status=DrivingLessonStatus.CANCELLED,
        starts_at=starts_at + timedelta(days=1),
        ends_at=starts_at + timedelta(days=1, minutes=90),
        practice_units=1,
    )
    # Late cancellation by the student: the hours are forfeited for billing.
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        category=category,
        status=DrivingLessonStatus.CANCELLED,
        starts_at=starts_at + timedelta(days=2),
        ends_at=starts_at + timedelta(days=2, minutes=90),
        practice_units=1,
        hours_forfeited=True,
    )

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/")

    assert response.status_code == 200
    assert response.data["practiceBalance"] == {
        "requiredUnits": 30,
        "completedUnits": 8,
        "scheduledUnits": 2,
        "cancelledUnits": 2,
        "noShowUnits": 0,
        "remainingUnits": 22,
        "remainingAfterScheduledUnits": 20,
        "lateCancellationLostUnits": 1,
        "completionPercent": 27,
        "additionalPurchasedUnits": 0,
        "additionalUsedUnits": 0,
        "additionalScheduledUnits": 0,
        "additionalAvailableUnits": 0,
        "additionalBalances": [],
    }


def test_school_can_assign_instructor_to_student_course():
    manager = create_user("students-assign-manager@example.com")
    instructor_user = create_user(
        "students-assign-instructor@example.com",
        first_name="Adam",
        last_name="Instruktor",
        phone="+48 777 888 999",
    )
    student = create_user("students-assign-student@example.com")
    school = create_school("OSK Przypisanie Instruktora")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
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

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/instructor/",
        {
            "instructorUuid": str(instructor.user.uuid),
            "note": "Kursant czekał na wolny termin u preferowanego instruktora.",
        },
        format="json",
    )

    assert response.status_code == 200
    enrollment.refresh_from_db()
    assert enrollment.assigned_instructor == instructor
    assert enrollment.assigned_instructor_at is not None
    assert enrollment.instructor_name == "Adam Instruktor"
    assert enrollment.instructor_phone == "+48 777 888 999"
    assert enrollment.instructor_assignment_note == (
        "Kursant czekał na wolny termin u preferowanego instruktora."
    )
    assert response.data["instructor"]["uuid"] == str(instructor.user.uuid)
    assert response.data["instructor"]["name"] == "Adam Instruktor"
    assert response.data["instructor"]["phone"] == "+48 777 888 999"
    assert response.data["instructor"]["assigned"] is True
    card = client.get(f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/")
    assert response.data == card.data

    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.INSTRUCTOR_ASSIGNED,
        title="Przypisano instruktora",
        action_url=f"/moje-kursy/{enrollment.uuid}",
    ).exists()
    assert UserNotification.objects.filter(
        user=instructor_user,
        type=UserNotificationType.NEW_STUDENT_ASSIGNED,
        title="Przypisano kursanta",
        action_url=f"/szkoly/{school.slug}/kursanci/{enrollment.uuid}/instruktor",
    ).exists()

    history = CourseInstructorAssignmentHistory.objects.get(enrollment=enrollment)
    assert history.school == school
    assert history.action == "ASSIGNED"
    assert history.previous_instructor is None
    assert history.assigned_instructor == instructor
    assert history.changed_by == manager
    assert history.note == "Kursant czekał na wolny termin u preferowanego instruktora."
    assert response.data["instructorAssignmentHistory"][0]["action"] == "ASSIGNED"
    assert (
        response.data["instructorAssignmentHistory"][0]["assignedInstructorName"]
        == "Adam Instruktor"
    )
    assert response.data["instructorAssignmentHistory"][0]["changedByName"] == manager.email


def test_school_cannot_assign_an_instructor_to_a_closed_course():
    """The register entry already snapshots the instructor at
    closing, so reassigning one afterwards must not silently rewrite it."""
    manager = create_user("students-assign-closed-manager@example.com")
    instructor_user = create_user(
        "students-assign-closed-instructor@example.com",
        first_name="Ewa",
        last_name="Instruktorka",
    )
    student = create_user("students-assign-closed-student@example.com")
    school = create_school("OSK Zamkniety Kurs Instruktor")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="INACTIVE",
        started_at=date(2026, 1, 10),
        closed_at=timezone.now(),
        closure_reason=CourseClosureReason.COMPLETED,
    )

    client = authenticated_client(manager)

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/instructor/",
        {"instructorUuid": str(instructor.user.uuid)},
        format="json",
    )

    assert response.status_code == 400
    enrollment.refresh_from_db()
    assert enrollment.assigned_instructor is None
    assert not CourseInstructorAssignmentHistory.objects.filter(enrollment=enrollment).exists()


def test_school_can_track_instructor_change_and_unassignment_history():
    manager = create_user("students-change-manager@example.com")
    first_instructor_user = create_user(
        "students-change-first@example.com",
        first_name="Adam",
        last_name="Pierwszy",
    )
    second_instructor_user = create_user(
        "students-change-second@example.com",
        first_name="Ewa",
        last_name="Druga",
    )
    student = create_user("students-change-student@example.com")
    school = create_school("OSK Historia Instruktora")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    first_instructor = create_membership(
        first_instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    second_instructor = create_membership(
        second_instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=first_instructor,
        instructor_name="Adam Pierwszy",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(manager)

    change_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/instructor/",
        {
            "instructorUuid": str(second_instructor.user.uuid),
            "note": "Zmiana ze względu na szybszy start jazd.",
        },
        format="json",
    )
    unassign_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/instructor/",
        {"instructorUuid": None, "note": "Kursant wraca do kolejki."},
        format="json",
    )

    assert change_response.status_code == 200
    assert unassign_response.status_code == 200
    history = list(CourseInstructorAssignmentHistory.objects.filter(enrollment=enrollment))
    assert [entry.action for entry in history] == ["UNASSIGNED", "CHANGED"]
    assert history[0].previous_instructor == second_instructor
    assert history[0].assigned_instructor is None
    assert history[1].previous_instructor == first_instructor
    assert history[1].assigned_instructor == second_instructor
    assert unassign_response.data["instructor"]["assigned"] is False
    assert unassign_response.data["instructorAssignmentHistory"][0]["action"] == "UNASSIGNED"


def test_school_can_create_instructor_assignment_proposal():
    manager = create_user("students-proposal-manager@example.com")
    preferred_user = create_user("students-proposal-preferred@example.com")
    proposed_user = create_user(
        "students-proposal-new@example.com",
        first_name="Ewa",
        last_name="Szybka",
    )
    student = create_user("students-proposal-student@example.com")
    school = create_school("OSK Propozycja Instruktora")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    preferred_membership = create_membership(
        preferred_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    proposed_membership = create_membership(
        proposed_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=preferred_membership,
        instructor_name="Obecny Instruktor",
        started_at=date(2026, 1, 10),
    )

    client = authenticated_client(manager)

    proposal_url = (
        f"/api/v1/schools/memberships/{school.uuid}/students/"
        f"{enrollment.uuid}/instructor-proposals/"
    )
    response = client.post(
        proposal_url,
        {
            "instructorUuid": str(proposed_membership.user.uuid),
            "reason": "LONG_WAIT",
            "message": "Ewa ma wolne terminy już w tym tygodniu.",
        },
        format="json",
    )

    assert response.status_code == 200
    proposal = InstructorAssignmentProposal.objects.get(enrollment=enrollment)
    assert proposal.school == school
    assert proposal.status == "PENDING"
    assert proposal.reason == "LONG_WAIT"
    assert proposal.proposed_instructor == proposed_membership
    assert proposal.previous_assigned_instructor == preferred_membership
    assert proposal.created_by == manager
    assert proposal.expires_at > timezone.now()
    assert response.data["instructorAssignmentProposals"][0]["status"] == "PENDING"
    assert (
        response.data["instructorAssignmentProposals"][0]["proposedInstructorName"] == "Ewa Szybka"
    )
    assert response.data["instructorAssignmentHistory"][0]["action"] == "PROPOSAL_SENT"
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.INSTRUCTOR_PROPOSAL,
        title="Propozycja innego instruktora",
        action_url=f"/moje-kursy/{enrollment.uuid}",
    ).exists()


def test_school_can_cancel_instructor_assignment_proposal():
    manager = create_user("students-proposal-cancel-manager@example.com")
    proposed_user = create_user("students-proposal-cancel-instructor@example.com")
    student = create_user("students-proposal-cancel-student@example.com")
    school = create_school("OSK Anulowanie Propozycji")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    proposed_membership = create_membership(
        proposed_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    proposal = InstructorAssignmentProposal.objects.create(
        enrollment=enrollment,
        school=school,
        proposed_instructor=proposed_membership,
        created_by=manager,
        reason="NO_AVAILABILITY",
        message="Propozycja testowa.",
        expires_at=timezone.now() + timedelta(days=3),
    )

    client = authenticated_client(manager)

    cancel_url = (
        f"/api/v1/schools/memberships/{school.uuid}/students/"
        f"{enrollment.uuid}/instructor-proposals/{proposal.uuid}/cancel/"
    )
    response = client.patch(
        cancel_url,
        {"note": "Instruktor jednak nie ma wolnych terminów."},
        format="json",
    )

    assert response.status_code == 200
    proposal.refresh_from_db()
    assert proposal.status == "CANCELLED"
    assert proposal.response_note == "Instruktor jednak nie ma wolnych terminów."
    assert proposal.responded_at is not None
    assert response.data["instructorAssignmentProposals"][0]["status"] == "CANCELLED"
    assert response.data["instructorAssignmentHistory"][0]["action"] == "PROPOSAL_CANCELLED"


def test_school_rejects_second_pending_instructor_assignment_proposal():
    manager = create_user("students-proposal-second-manager@example.com")
    first_user = create_user("students-proposal-second-first@example.com")
    second_user = create_user("students-proposal-second-second@example.com")
    student = create_user("students-proposal-second-student@example.com")
    school = create_school("OSK Jedna Propozycja")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    first_membership = create_membership(
        first_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    second_membership = create_membership(
        second_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    InstructorAssignmentProposal.objects.create(
        enrollment=enrollment,
        school=school,
        proposed_instructor=first_membership,
        reason="LONG_WAIT",
        expires_at=timezone.now() + timedelta(days=3),
    )

    client = authenticated_client(manager)

    proposal_url = (
        f"/api/v1/schools/memberships/{school.uuid}/students/"
        f"{enrollment.uuid}/instructor-proposals/"
    )
    response = client.post(
        proposal_url,
        {
            "instructorUuid": str(second_membership.user.uuid),
            "reason": "OTHER",
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == ["proposal_already_pending"]


def test_school_can_create_new_proposal_after_previous_one_expired():
    manager = create_user("students-proposal-expired-manager@example.com")
    first_user = create_user("students-proposal-expired-first@example.com")
    second_user = create_user("students-proposal-expired-second@example.com")
    student = create_user("students-proposal-expired-student@example.com")
    school = create_school("OSK Wygasla Propozycja")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    first_membership = create_membership(
        first_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    second_membership = create_membership(
        second_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    expired_proposal = InstructorAssignmentProposal.objects.create(
        enrollment=enrollment,
        school=school,
        proposed_instructor=first_membership,
        reason="LONG_WAIT",
        expires_at=timezone.now() - timedelta(hours=1),
    )

    client = authenticated_client(manager)

    response = client.post(
        (
            f"/api/v1/schools/memberships/{school.uuid}/students/"
            f"{enrollment.uuid}/instructor-proposals/"
        ),
        {
            "instructorUuid": str(second_membership.user.uuid),
            "reason": "OTHER",
            "message": "Nowa propozycja po wygaśnięciu poprzedniej.",
        },
        format="json",
    )

    assert response.status_code == 200
    expired_proposal.refresh_from_db()
    assert expired_proposal.status == "EXPIRED"
    assert expired_proposal.responded_at is not None
    assert (
        InstructorAssignmentProposal.objects.filter(
            enrollment=enrollment,
            status="PENDING",
        ).count()
        == 1
    )
    assert [item["status"] for item in response.data["instructorAssignmentProposals"]] == [
        "PENDING",
        "EXPIRED",
    ]
    assert response.data["instructorAssignmentProposals"][0]["isActive"] is True
    assert response.data["instructorAssignmentProposals"][1]["isActive"] is False
    assert CourseInstructorAssignmentHistory.objects.filter(
        enrollment=enrollment,
        action="PROPOSAL_EXPIRED",
        assigned_instructor=first_membership,
    ).exists()


def test_school_student_instructor_assignment_rejects_wrong_category():
    manager = create_user("students-assign-category-manager@example.com")
    instructor_user = create_user("students-assign-category-instructor@example.com")
    student = create_user("students-assign-category-student@example.com")
    school = create_school("OSK Przypisanie Kategorii")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["A"],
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

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/instructor/",
        {"instructorUuid": str(instructor.user.uuid)},
        format="json",
    )

    assert response.status_code == 400
    assert "kategorii kursu" in str(response.data["instructorUuid"])


def test_school_student_detail_returns_operational_timeline():
    manager = create_user("students-timeline-manager@example.com")
    instructor_user = create_user(
        "students-timeline-instructor@example.com",
        first_name="Ewa",
        last_name="Instruktorka",
    )
    student = create_user("students-timeline@example.com")
    school = create_school("OSK Timeline Kursanta")
    category = get_category("B")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    CoursePayment.objects.create(
        user=student,
        enrollment=enrollment,
        amount=320000,
        provider_reference="DEMO-STUDENT-TIMELINE",
        status="SUCCEEDED",
        paid_at=timezone.now() - timedelta(days=5),
    )
    CourseInstructorAssignmentHistory.objects.create(
        enrollment=enrollment,
        school=school,
        assigned_instructor=instructor,
        changed_by=manager,
        action="ASSIGNED",
        note="Przypisano po rozmowie z kursantem.",
    )
    CourseDocument.objects.create(
        enrollment=enrollment,
        type="PKK",
        status="ACCEPTED",
        note="PKK zweryfikowane.",
        verified_by=manager,
        verified_at=timezone.now() - timedelta(days=2),
    )
    lesson = create_driving_lesson(
        enrollment=enrollment,
        school=school,
        category=category,
        instructor=instructor,
        topic=DrivingLessonTopic.EXAM_ROUTES,
        start_location="Plac manewrowy przy szkole",
        starts_at=timezone.now() + timedelta(days=1),
        ends_at=timezone.now() + timedelta(days=1, minutes=90),
    )
    completed_lesson = create_driving_lesson(
        enrollment=enrollment,
        school=school,
        category=category,
        instructor=instructor,
        status=DrivingLessonStatus.COMPLETED,
        topic=DrivingLessonTopic.MANEUVERS,
        completion_note="Kursant poprawił kontrolę sprzęgła na placu.",
        completed_by=instructor_user,
        completed_at=timezone.now() - timedelta(days=1),
        starts_at=timezone.now() - timedelta(days=1, hours=2),
        ends_at=timezone.now() - timedelta(days=1, minutes=30),
    )
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind="INTERNAL",
        type="THEORY",
        status="SCHEDULED",
        scheduled_at=timezone.now() + timedelta(days=7),
        created_by=manager,
        updated_by=manager,
    )

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/")

    assert response.status_code == 200
    timeline = response.data["timeline"]
    timeline_types = {item["type"] for item in timeline}
    assert "COURSE_ENROLLED" in timeline_types
    assert "PAYMENT_SUCCEEDED" in timeline_types
    assert "INSTRUCTOR_ASSIGNED" in timeline_types
    assert "DOCUMENT_ACCEPTED" in timeline_types
    assert "LESSON_SCHEDULED" in timeline_types
    assert "LESSON_COMPLETED" in timeline_types
    assert "EXAM_SCHEDULED" in timeline_types
    lesson_event = next(item for item in timeline if item["type"] == "LESSON_SCHEDULED")
    assert lesson_event["relatedObjectUuid"] == str(lesson.uuid)
    assert lesson_event["category"] == "LESSON"
    assert lesson_event["title"] == "Lekcja zaplanowana"
    assert "Trasy egzaminacyjne" in lesson_event["description"]
    assert "Start: Plac manewrowy przy szkole" in lesson_event["description"]
    completed_lesson_event = next(item for item in timeline if item["type"] == "LESSON_COMPLETED")
    assert completed_lesson_event["relatedObjectUuid"] == str(completed_lesson.uuid)
    assert "Kursant poprawił kontrolę sprzęgła na placu." in completed_lesson_event["description"]
    assert completed_lesson_event["actorName"] == "Ewa Instruktorka"
    assert [item["occurredAt"] for item in timeline] == sorted(
        [item["occurredAt"] for item in timeline],
        reverse=True,
    )


def test_school_student_detail_returns_operational_risks():
    manager = create_user("students-risks-manager@example.com")
    instructor_user = create_user("students-risks-instructor@example.com")
    student = create_user("students-risks@example.com")
    school = create_school("OSK Ryzyka Kursanta")
    category = get_category("B")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=instructor,
        assigned_instructor_at=timezone.now() - timedelta(days=2),
        started_at=date(2026, 1, 10),
        practice_done=18,
        practice_required=30,
    )
    CourseDocument.objects.create(
        enrollment=enrollment,
        type="PKK",
        status="ACCEPTED",
        verified_by=manager,
        verified_at=timezone.now() - timedelta(days=3),
    )
    CourseDocument.objects.create(
        enrollment=enrollment,
        type="MEDICAL_CERTIFICATE",
        status="ACCEPTED",
        verified_by=manager,
        verified_at=timezone.now() - timedelta(days=3),
    )
    CoursePayment.objects.create(
        user=student,
        enrollment=enrollment,
        amount=320000,
        provider_reference="DEMO-STUDENT-RISKS",
        status="FAILED",
    )
    CourseExam.objects.create(
        enrollment=enrollment,
        school=school,
        kind="STATE",
        type="PRACTICAL",
        status="SCHEDULED",
        scheduled_at=timezone.now() + timedelta(days=7),
        created_by=manager,
        updated_by=manager,
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        category=category,
        instructor=instructor,
        status=DrivingLessonStatus.CANCELLED,
        starts_at=timezone.now() - timedelta(days=2),
        ends_at=timezone.now() - timedelta(days=2, minutes=-90),
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        category=category,
        instructor=instructor,
        status=DrivingLessonStatus.CANCELLED,
        starts_at=timezone.now() - timedelta(days=1),
        ends_at=timezone.now() - timedelta(days=1, minutes=-90),
    )

    client = authenticated_client(manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/")

    assert response.status_code == 200
    risk_codes = {risk["code"] for risk in response.data["risks"]}
    assert "PAYMENT_MISSING" in risk_codes
    assert "FIRST_LESSON_NOT_SCHEDULED" in risk_codes
    assert "MANY_CANCELLED_LESSONS" in risk_codes
    assert "PRACTICE_HOURS_LOW_BEFORE_EXAM" in risk_codes
    assert "DOCUMENTS_MISSING" not in risk_codes
    assert response.data["risks"][0]["severity"] in {"HIGH", "MEDIUM", "LOW"}


def test_school_students_require_student_view_permission():
    user = create_user("no-student-view@example.com")
    school = create_school("OSK Bez Dostępu Do Kursantów")
    create_membership(user, school, {"canViewStaff": True})
    client = authenticated_client(user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/students/")

    assert response.status_code == 403


def test_assigning_against_the_learner_pick_needs_a_reason():
    manager = create_user("override-manager@example.com")
    student = create_user("override-student@example.com")
    school = create_school("OSK Wybor Kursanta")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    picked = create_membership(
        create_user("override-picked@example.com", first_name="Marta", last_name="Wybrana"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    other = create_membership(
        create_user("override-other@example.com", first_name="Adam", last_name="Inny"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        preferred_instructor=picked,
        started_at=date(2026, 1, 5),
    )
    client = authenticated_client(manager)
    url = f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/instructor/"

    refused = client.patch(url, {"instructorUuid": str(other.user.uuid)}, format="json")

    assert refused.status_code == 400
    assert "preference_override_requires_reason" in str(refused.data["codes"])
    enrollment.refresh_from_db()
    assert enrollment.assigned_instructor is None

    # The instructor the learner asked for needs nothing extra, which is the
    # half of this rule that must not turn into a wall on the normal path.
    allowed = client.patch(url, {"instructorUuid": str(picked.user.uuid)}, format="json")

    assert allowed.status_code == 200
    enrollment.refresh_from_db()
    assert enrollment.assigned_instructor == picked


def test_an_override_with_a_reason_is_recorded_as_its_own_history_event():
    manager = create_user("override2-manager@example.com")
    student = create_user("override2-student@example.com")
    school = create_school("OSK Odstepstwo")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    picked = create_membership(
        create_user("override2-picked@example.com", first_name="Marta", last_name="Wybrana"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    other = create_membership(
        create_user("override2-other@example.com", first_name="Adam", last_name="Inny"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        preferred_instructor=picked,
        started_at=date(2026, 1, 5),
    )
    client = authenticated_client(manager)

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/instructor/",
        {
            "instructorUuid": str(other.user.uuid),
            "overrideReason": "Preferowany instruktor jest na dlugim zwolnieniu.",
        },
        format="json",
    )

    assert response.status_code == 200
    enrollment.refresh_from_db()
    assert enrollment.assigned_instructor == other
    # Its own action, so the register shows the departure from the pick without
    # anyone opening the notes of every ordinary change.
    history = CourseInstructorAssignmentHistory.objects.filter(enrollment=enrollment).latest(
        "created_at"
    )
    assert history.action == "PREFERENCE_OVERRIDE"
    # The learner picked someone else, so both sides hear about the school's decision.
    assert UserNotification.objects.filter(user=student).exists()
    assert UserNotification.objects.filter(user=other.user).exists()


def test_a_learner_accepting_a_proposal_is_seated_without_a_reason():
    manager = create_user("consent-manager@example.com")
    student = create_user("consent-student@example.com")
    school = create_school("OSK Zgoda Kursanta")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    picked = create_membership(
        create_user("consent-picked@example.com", first_name="Marta", last_name="Wybrana"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    proposed = create_membership(
        create_user("consent-proposed@example.com", first_name="Adam", last_name="Proponowany"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        preferred_instructor=picked,
        started_at=date(2026, 1, 5),
    )

    sent = authenticated_client(manager).post(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/instructor-proposals/",
        {"instructorUuid": str(proposed.user.uuid), "reason": "VACATION"},
        format="json",
    )
    assert sent.status_code == 200
    proposal = InstructorAssignmentProposal.objects.get(enrollment=enrollment)

    # The guard must not stand in the way of the path it exists to protect:
    # the learner said yes, so no reason is owed by anybody.
    answered = authenticated_client(student).patch(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/instructor-proposals/{proposal.uuid}/response/",
        {"accepted": True},
        format="json",
    )

    assert answered.status_code == 200
    proposal.refresh_from_db()
    assert proposal.status == InstructorAssignmentProposalStatus.ACCEPTED
    enrollment.refresh_from_db()
    assert enrollment.assigned_instructor == proposed
