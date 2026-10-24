from datetime import date, time, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    CourseInstallment,
    DrivingLessonTopic,
    InstructorAvailabilitySlot,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, OWNER_WORK_PERMISSIONS
from apps.schools.services.lesson_conflicts import build_lesson_time_label
from apps.users.models import UserNotification, UserNotificationType
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_lesson_fixture,
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    create_weekly_availability,
    get_category,
    get_next_available_lesson_start,
)

pytestmark = pytest.mark.django_db


@pytest.mark.parametrize("closed_by_school", [False, True], ids=["vacation", "school-closure"])
def test_school_lesson_schedule_blocks_instructor_vacation_but_not_a_school_closure(
    closed_by_school,
):
    """The office may still plan into a closure; only a learner's booking is refused there."""
    manager = create_user("lesson-vacation-manager@example.com")
    student = create_user("lesson-vacation-student@example.com")
    instructor_user = create_user("lesson-vacation-instructor@example.com")
    school = create_school("OSK Urlopy")
    create_weekly_availability(school)
    category = get_category("B")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor)
    vehicle = create_vehicle(school, category)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    starts_at = get_next_available_lesson_start(days_ahead=2)
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=None if closed_by_school else instructor,
        date=timezone.localdate(starts_at),
        starts_at=time(0, 0),
        ends_at=time(23, 59),
        is_available=False,
        note="Urlop",
    )

    client = authenticated_client(manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(instructor.user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            "startsAt": starts_at.isoformat(),
            "endsAt": (starts_at + timedelta(minutes=90)).isoformat(),
            "practiceUnits": 2,
        },
        format="json",
    )

    # A structured, detectable error (not a plain string) so the
    # client can offer the same "add availability and proceed" recovery the
    # calendar's drag-to-reschedule flow already has.
    if closed_by_school:
        assert response.status_code == 201
    else:
        assert response.status_code == 400
        assert response.data["codes"]["availability"] == ["outside_instructor_availability"]


def test_school_lesson_can_be_scheduled_by_manager():
    manager = create_user("lesson-manager@example.com")
    student = create_user("lesson-new-student@example.com")
    instructor_user = create_user("lesson-new-instructor@example.com")
    school = create_school("OSK Planowanie Lekcji")
    create_weekly_availability(school)
    category = get_category("B")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor)
    vehicle = create_vehicle(school, category)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    starts_at = get_next_available_lesson_start(days_ahead=2)

    client = authenticated_client(manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(instructor.user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            "startsAt": starts_at.isoformat(),
            "endsAt": (starts_at + timedelta(minutes=90)).isoformat(),
            "topic": DrivingLessonTopic.CITY_TRAFFIC,
            "startLocation": "Plac manewrowy OSK Planowanie",
            "startLocationNote": "Wejście od strony biura.",
        },
        format="json",
    )

    assert response.status_code == 201
    enrollment.refresh_from_db()
    assert enrollment.next_lesson_at == starts_at
    assert response.data["status"] == "scheduled"
    assert response.data["topic"] == DrivingLessonTopic.CITY_TRAFFIC
    assert response.data["topicLabel"] == "Ruch miejski"
    assert response.data["practiceUnits"] == 1.5
    assert response.data["startLocation"] == "Plac manewrowy OSK Planowanie"
    assert response.data["startLocationNote"] == "Wejście od strony biura."
    assert response.data["canCancel"] is True
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.LESSON_CONFIRMED,
    ).exists()


def test_school_lesson_schedule_allows_manager_to_pick_expired_vehicle():
    """A vehicle past its inspection or OC date is not hard-blocked here: the office sees the
    expiry and decides; status is the only hard gate (docs/features/vehicles.md).
    """
    manager = create_user("lesson-expired-vehicle-manager@example.com")
    student = create_user("lesson-expired-vehicle-student@example.com")
    instructor_user = create_user("lesson-expired-vehicle-instructor@example.com")
    school = create_school("OSK Auto Po Terminie")
    create_weekly_availability(school)
    category = get_category("B")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor)
    today = timezone.localdate()
    vehicle = create_vehicle(
        school,
        category,
        inspection_valid_until=today - timedelta(days=9),
    )
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    starts_at = get_next_available_lesson_start(days_ahead=2)

    client = authenticated_client(manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(instructor.user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            "startsAt": starts_at.isoformat(),
            "endsAt": (starts_at + timedelta(minutes=90)).isoformat(),
            "topic": DrivingLessonTopic.CITY_TRAFFIC,
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["vehicleUuid"] == str(vehicle.uuid)


def test_school_lesson_schedule_blocks_student_conflict():
    student, instructor_user, school, enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-conflict-manager@example.com")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    category = get_category("B")
    second_instructor = create_membership(
        create_user("lesson-conflict-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, second_instructor)
    second_vehicle = create_vehicle(
        school,
        category,
        brand="Hyundai",
        model="i20",
        year=2024,
    )

    client = authenticated_client(manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(second_instructor.user.uuid),
            "vehicleUuid": str(second_vehicle.uuid),
            "category": "B",
            "startsAt": (lesson.starts_at + timedelta(minutes=15)).isoformat(),
            "endsAt": (lesson.ends_at + timedelta(minutes=15)).isoformat(),
            "practiceUnits": 1,
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data["conflicts"] == [
        {
            "field": "enrollmentUuid",
            # The office gets the blocking lesson's own time and
            # instructor, not a bare "already taken".
            "message": (
                "Kursant ma już zaplanowaną jazdę "
                f"{build_lesson_time_label(lesson)} "
                f"z instruktorem {instructor_user.first_name} {instructor_user.last_name}."
            ),
        }
    ]
    assert UserNotification.objects.filter(user=student).count() == 0


def test_school_lesson_options_can_be_filtered_by_category():
    manager = create_user("lesson-options-manager@example.com")
    school = create_school("OSK Opcje Lekcji")
    category_b = get_category("B")
    category_a = get_category("A")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    instructor_b = create_membership(
        create_user("lesson-options-b-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_membership(
        create_user("lesson-options-a-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["A"],
    )
    student_b = create_user("lesson-options-b-student@example.com")
    create_enrollment(
        user=student_b,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    create_enrollment(
        user=create_user("lesson-options-a-student@example.com"),
        school=school,
        category="A",
        course_label="Motocyklowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    # The registration number is what tells two same-model cars
    # apart, so it travels in the name this option list offers, not only in
    # the fleet table.
    vehicle_b = create_vehicle(school, category_b, registration_number="WI 10001")
    create_vehicle(school, category_a, brand="Yamaha", model="MT-07", year=2024)

    client = authenticated_client(manager)
    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/options/",
        {"category": "B"},
    )

    assert response.status_code == 200
    assert response.data["students"] == [
        {
            "uuid": str(student_b.course_enrollments.get().uuid),
            "name": student_b.email,
            "email": student_b.email,
            "category": "B",
            "startedAt": date(2026, 1, 10),
            "overdueInstallmentAmount": 0,
            "accountActivated": True,
        }
    ]
    assert [item["uuid"] for item in response.data["instructors"]] == [str(instructor_b.user.uuid)]
    assert response.data["vehicles"] == [
        {
            "uuid": str(vehicle_b.uuid),
            "name": "Toyota Yaris · WI 10001",
            "category": "B",
            "inspectionValidUntil": None,
            "inspectionExpired": False,
            "insuranceValidUntil": None,
            "insuranceExpired": False,
        }
    ]


def test_school_lesson_options_tell_two_enrolments_of_one_student_apart():
    """The option carries the course start date, which the dialog shows, so two enrolments of one
    learner in one category can be told apart.
    """
    manager = create_user("lesson-options-twice-manager@example.com")
    school = create_school("OSK Dwa Zapisy")
    get_category("B")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    student = create_user("lesson-options-twice-student@example.com")
    for started_at in (date(2026, 2, 14), date(2025, 3, 4)):
        create_enrollment(
            user=student,
            school=school,
            category="B",
            course_label="Standardowy",
            status="ACTIVE",
            started_at=started_at,
        )

    client = authenticated_client(manager)
    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/options/",
        {"category": "B"},
    )

    assert response.status_code == 200
    # Read off the rendered body, not `response.data`: this view returns the
    # service's own dicts and the serializer only describes the schema, so the
    # ISO date a client actually receives exists only after rendering.
    students = response.json()["students"]
    # Newest first, matching `CourseEnrollment.Meta.ordering`: the dialog
    # preselects the first row, and a restarted course's current enrolment is
    # the newer one.
    assert [option["startedAt"] for option in students] == ["2026-02-14", "2025-03-04"]
    assert len({option["uuid"] for option in students}) == 2
    # Everything else about the two rows is identical, which is the point.
    assert {option["name"] for option in students} == {student.email}


def test_school_lesson_options_carry_expired_vehicle_documents():
    """A vehicle past its inspection or OC date is still offered, so the expiry travels with the
    option, as an overdue instalment does with a student option.
    """
    manager = create_user("lesson-vehicle-expiry-manager@example.com")
    school = create_school("OSK Terminy Pojazdow")
    category = get_category("B")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    today = timezone.localdate()
    expired_vehicle = create_vehicle(
        school,
        category,
        brand="Kia",
        model="Rio",
        inspection_valid_until=today - timedelta(days=9),
        insurance_valid_until=today - timedelta(days=1),
    )
    compliant_vehicle = create_vehicle(
        school,
        category,
        brand="Skoda",
        model="Fabia",
        inspection_valid_until=today + timedelta(days=30),
        insurance_valid_until=today + timedelta(days=30),
    )

    client = authenticated_client(manager)
    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/lessons/options/")

    assert response.status_code == 200
    vehicles_by_uuid = {item["uuid"]: item for item in response.data["vehicles"]}
    expired_option = vehicles_by_uuid[str(expired_vehicle.uuid)]
    assert expired_option["inspectionExpired"] is True
    assert expired_option["inspectionValidUntil"] == today - timedelta(days=9)
    assert expired_option["insuranceExpired"] is True
    assert expired_option["insuranceValidUntil"] == today - timedelta(days=1)

    compliant_option = vehicles_by_uuid[str(compliant_vehicle.uuid)]
    assert compliant_option["inspectionExpired"] is False
    assert compliant_option["insuranceExpired"] is False


def test_school_lesson_options_carry_overdue_installment_amount():
    """The warning the student's card shows must travel with the
    scheduling option, since the office schedules lessons from this screen
    without ever opening the student's card."""
    manager = create_user("lesson-overdue-manager@example.com")
    school = create_school("OSK Zaleglosci")
    get_category("B")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    student = create_user("lesson-overdue-student@example.com")
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    today = timezone.localdate()
    # Overdue: unpaid, due in the past.
    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=1500,
        due_on=today - timedelta(days=10),
    )
    # Not overdue: due in the future.
    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=800,
        due_on=today + timedelta(days=20),
    )
    # Not overdue: past due date, but already paid.
    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=500,
        due_on=today - timedelta(days=5),
        paid_at=timezone.now(),
    )

    client = authenticated_client(manager)
    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/options/",
    )

    assert response.status_code == 200
    [student_option] = response.data["students"]
    assert student_option["uuid"] == str(enrollment.uuid)
    assert student_option["overdueInstallmentAmount"] == 1500


def test_scheduling_options_mark_a_learner_who_never_signed_in():
    """A proposed date needs the learner's confirmation, so the option says
    whether anybody can give it."""
    school = create_school("OSK Opcje Bez Konta")
    manager = create_user("lesson-options-no-account-manager@example.com")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS, categories=["B"])
    learner = create_user("lesson-options-no-account@example.com", email_verified_at=None)
    learner.set_unusable_password()
    learner.save(update_fields=["password"])
    create_enrollment(user=learner, school=school, category="B", started_at=date(2026, 1, 10))

    response = authenticated_client(manager).get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/options/"
    )

    assert response.status_code == 200
    [student_option] = response.data["students"]
    assert student_option["accountActivated"] is False


def test_school_lesson_can_be_scheduled_outside_school_hours():
    manager = create_user("lesson-soft-manager@example.com")
    student = create_user("lesson-soft-student@example.com")
    instructor_user = create_user("lesson-soft-instructor@example.com")
    school = create_school("OSK Miekkie Godziny")
    # School hours 08:00-18:00, instructor available wider 06:00-22:00.
    create_weekly_availability(school, start=time(8, 0), end=time(18, 0))
    category = get_category("B")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor, start=time(6, 0), end=time(22, 0))
    vehicle = create_vehicle(school, category)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    # 19:00 is outside school hours (08-18) but inside instructor hours (06-22).
    starts_at = get_next_available_lesson_start(days_ahead=2).replace(
        hour=19, minute=0, second=0, microsecond=0
    )

    client = authenticated_client(manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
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

    assert response.status_code == 201
    assert response.data["status"] == "scheduled"
