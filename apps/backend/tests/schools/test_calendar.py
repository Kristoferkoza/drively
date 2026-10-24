from datetime import date, time, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    Branch,
    DrivingLessonStatus,
    InstructorAvailabilitySlot,
    InstructorBookableLessonSlot,
    SchoolStaffDataScope,
    SchoolStaffMembership,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
    OWNER_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_bookable_lesson_slot,
    create_driving_lesson,
    create_enrollment,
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


def _create_calendar_fixture():
    manager = create_user("calendar-manager@example.com")
    instructor_user = create_user(
        "calendar-instructor@example.com",
        first_name="Adam",
        last_name="Instruktor",
    )
    student = create_user(
        "calendar-student@example.com",
        first_name="Julia",
        last_name="Nowak",
    )
    school = create_school("OSK Kalendarz")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    category = get_category("B")
    create_weekly_availability(school, start=time(8, 0), end=time(16, 0))
    create_weekly_availability(
        school,
        instructor,
        start=time(8, 0),
        end=time(16, 0),
    )
    target_start = get_next_available_lesson_start(days_ahead=3)
    target_date = target_start.date()
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=instructor,
        date=target_date,
        starts_at=time(12, 0),
        ends_at=time(13, 0),
        is_available=False,
        note="Przerwa w pracy",
    )
    bookable_slot = create_bookable_lesson_slot(
        school,
        instructor,
        date_value=target_date,
        start=time(8, 0),
        end=time(9, 30),
        note="Poranny slot",
    )
    vehicle = create_vehicle(school, category)
    enrollment = create_enrollment(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=instructor,
        started_at=date(2026, 1, 10),
        practice_done=4,
        practice_required=30,
    )
    lesson = create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.PROPOSED,
        starts_at=target_start,
        ends_at=target_start + timedelta(minutes=90),
        practice_units=1.5,
    )
    return manager, instructor_user, school, instructor, target_date, bookable_slot, lesson


def test_school_calendar_range_returns_calendar_layers():
    manager, _instructor_user, school, instructor, target_date, bookable_slot, lesson = (
        _create_calendar_fixture()
    )
    client = authenticated_client(manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/range/",
        {
            "dateFrom": target_date.isoformat(),
            "dateTo": target_date.isoformat(),
            "instructorUuid": str(instructor.user.uuid),
        },
    )

    assert response.status_code == 200
    assert response.data["schoolUuid"] == str(school.uuid)
    assert response.data["dateFrom"] == target_date.isoformat()
    assert response.data["dateTo"] == target_date.isoformat()
    assert response.data["instructors"] == [
        {
            "uuid": str(instructor.user.uuid),
            "name": "Adam Instruktor",
            "email": instructor.user.email,
            "categories": ["B"],
            "isCurrentUser": False,
            "canManageSlots": True,
            "preferredLessonDurationMinutes": 90,
        }
    ]
    assert response.data["legend"] == [
        {"type": "lesson", "label": "Jazdy i propozycje terminów"},
        {"type": "bookable_slot", "label": "Wolne terminy do rezerwacji"},
        {"type": "availability_segment", "label": "Dostępność i niedostępność"},
    ]
    event_types = {event["type"] for event in response.data["events"]}
    assert "school_availability" not in event_types
    assert {
        "availability_segment",
        "bookable_slot",
        "lesson",
    }.issubset(event_types)

    # A date exception partly overlapping the weekly schedule resolves into three
    # non-overlapping segments, not two competing peers.
    availability_segments = [
        event
        for event in response.data["events"]
        if event["type"] == "availability_segment"
        and event["instructorUuid"] == str(instructor.user.uuid)
    ]
    assert len(availability_segments) == 3
    segments_by_range = {
        (segment["startTime"], segment["endTime"]): segment for segment in availability_segments
    }
    morning = segments_by_range[("08:00", "12:00")]
    assert morning["title"] == "Grafik instruktora"
    assert morning["tone"] == "secondary"
    assert morning["isBlocking"] is False

    blocked = segments_by_range[("12:00", "13:00")]
    assert blocked["title"] == "Niedostępność instruktora"
    assert blocked["tone"] == "destructive"
    assert blocked["isBlocking"] is True
    assert blocked["note"] == "Przerwa w pracy"

    afternoon = segments_by_range[("13:00", "16:00")]
    assert afternoon["title"] == "Grafik instruktora"
    assert afternoon["isBlocking"] is False

    bookable_event = next(
        event for event in response.data["events"] if event["type"] == "bookable_slot"
    )
    assert bookable_event["uuid"] == str(bookable_slot.uuid)
    assert bookable_event["startTime"] == "08:00"
    assert bookable_event["statusLabel"] == "Dostępny dla kursantów"

    lesson_event = next(
        event for event in response.data["events"] if event["uuid"] == str(lesson.uuid)
    )
    assert lesson_event["type"] == "lesson"
    assert lesson_event["status"] == "proposed"
    assert lesson_event["statusLabel"] == "Oczekuje na potwierdzenie"
    assert lesson_event["studentName"] == "Julia Nowak"


def test_school_calendar_range_hides_inactive_bookable_slots():
    manager, _instructor_user, school, instructor, target_date, bookable_slot, _lesson = (
        _create_calendar_fixture()
    )
    bookable_slot.is_active = False
    bookable_slot.save(update_fields=["is_active", "updated_at"])
    client = authenticated_client(manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/range/",
        {
            "dateFrom": target_date.isoformat(),
            "dateTo": target_date.isoformat(),
            "instructorUuid": str(instructor.user.uuid),
        },
    )

    assert response.status_code == 200
    assert all(event["type"] != "bookable_slot" for event in response.data["events"])


def test_instructor_calendar_defaults_to_own_calendar():
    _manager, instructor_user, school, instructor, target_date, _bookable_slot, _lesson = (
        _create_calendar_fixture()
    )
    client = authenticated_client(instructor_user)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/range/",
        {
            "dateFrom": target_date.isoformat(),
            "dateTo": target_date.isoformat(),
        },
    )

    assert response.status_code == 200
    assert response.data["instructors"][0]["uuid"] == str(instructor.user.uuid)
    assert response.data["instructors"][0]["isCurrentUser"] is True
    assert any(event["type"] == "lesson" for event in response.data["events"])


def test_manager_calendar_scopes_events_to_default_instructor():
    manager, _instructor_user, school, instructor, target_date, _bookable_slot, lesson = (
        _create_calendar_fixture()
    )
    # Demote the manager to a back-office viewer who may see every instructor but
    # does not teach, so the default scope falls to the first teaching instructor
    # in the roster instead of their own (empty) calendar.
    SchoolStaffMembership.objects.filter(user=manager, school=school).update(
        permissions={"canViewStaff": True, "canManageLessons": True},
    )
    # A second teaching instructor sorting after the default ("Instruktor" <
    # "Zielinski") with their own lesson on the same day.
    other_instructor_user = create_user(
        "calendar-other-instructor@example.com",
        first_name="Bartek",
        last_name="Zielinski",
    )
    other_instructor = create_membership(
        other_instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    category = get_category("B")
    other_vehicle = create_vehicle(school, category, brand="Skoda", model="Fabia")
    other_enrollment = create_enrollment(
        user=create_user("calendar-other-student@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=other_instructor,
        started_at=date(2026, 1, 10),
        practice_done=2,
        practice_required=30,
    )
    other_lesson = create_driving_lesson(
        enrollment=other_enrollment,
        school=school,
        instructor=other_instructor,
        vehicle=other_vehicle,
        category=category,
        status=DrivingLessonStatus.PROPOSED,
        starts_at=lesson.starts_at,
        ends_at=lesson.ends_at,
        practice_units=1.5,
    )
    client = authenticated_client(manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/range/",
        {
            "dateFrom": target_date.isoformat(),
            "dateTo": target_date.isoformat(),
        },
    )

    assert response.status_code == 200
    # The picker still lists the full teaching roster...
    instructor_uuids = {row["uuid"] for row in response.data["instructors"]}
    assert instructor_uuids == {
        str(instructor.user.uuid),
        str(other_instructor.user.uuid),
    }
    # ...but events are scoped to the default instructor, so the other
    # instructor's lesson is not fetched.
    event_uuids = {event["uuid"] for event in response.data["events"]}
    assert str(lesson.uuid) in event_uuids
    assert str(other_lesson.uuid) not in event_uuids
    lesson_instructor_uuids = {
        event["instructorUuid"] for event in response.data["events"] if event["type"] == "lesson"
    }
    assert lesson_instructor_uuids == {str(instructor.user.uuid)}


# A branch-scoped office member could view and target any
# instructor's calendar, because `can_view_all` (a permission check) was the
# only gate; the branch a member is actually assigned to never entered it.


def _create_branch_scoped_calendar_fixture():
    school = create_school("OSK Kalendarz Oddziały")
    branch = Branch.objects.create(school=school, name="Mokotów")
    other_branch = Branch.objects.create(school=school, name="Praga")

    clerk_user = create_user("calendar-branch-clerk@example.com")
    clerk = create_membership(
        clerk_user,
        school,
        {"canManageLessons": True},
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    clerk.branches.set([branch])

    own_branch_instructor_user = create_user(
        "calendar-branch-own@example.com", first_name="Ola", last_name="Bliska"
    )
    own_branch_instructor = create_membership(
        own_branch_instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    own_branch_instructor.branches.set([branch])

    other_branch_instructor_user = create_user(
        "calendar-branch-other@example.com", first_name="Piotr", last_name="Daleki"
    )
    other_branch_instructor = create_membership(
        other_branch_instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    other_branch_instructor.branches.set([other_branch])

    target_start = get_next_available_lesson_start(days_ahead=3)
    return (
        school,
        clerk_user,
        own_branch_instructor,
        other_branch_instructor,
        target_start.date(),
    )


def test_branch_scoped_office_calendar_picker_excludes_the_other_branch():
    school, clerk_user, own_branch_instructor, other_branch_instructor, target_date = (
        _create_branch_scoped_calendar_fixture()
    )
    client = authenticated_client(clerk_user)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/range/",
        {"dateFrom": target_date.isoformat(), "dateTo": target_date.isoformat()},
    )

    assert response.status_code == 200
    instructor_uuids = {row["uuid"] for row in response.data["instructors"]}
    assert instructor_uuids == {str(own_branch_instructor.user.uuid)}
    assert str(other_branch_instructor.user.uuid) not in instructor_uuids


def test_branch_scoped_office_cannot_target_another_branchs_instructor_by_uuid():
    school, clerk_user, _own_branch_instructor, other_branch_instructor, target_date = (
        _create_branch_scoped_calendar_fixture()
    )
    client = authenticated_client(clerk_user)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/range/",
        {
            "dateFrom": target_date.isoformat(),
            "dateTo": target_date.isoformat(),
            "instructorUuid": str(other_branch_instructor.user.uuid),
        },
    )

    assert response.status_code == 403


def test_branch_scoped_office_can_target_its_own_branchs_instructor_by_uuid():
    school, clerk_user, own_branch_instructor, _other_branch_instructor, target_date = (
        _create_branch_scoped_calendar_fixture()
    )
    client = authenticated_client(clerk_user)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/range/",
        {
            "dateFrom": target_date.isoformat(),
            "dateTo": target_date.isoformat(),
            "instructorUuid": str(own_branch_instructor.user.uuid),
        },
    )

    assert response.status_code == 200
    assert response.data["instructors"][0]["uuid"] == str(own_branch_instructor.user.uuid)


def test_branch_scoped_office_with_no_matching_instructor_sees_no_events_not_the_whole_school():
    """An empty branch-filtered roster must show no lessons,
    not fall through to the school's unfiltered query.
    """
    school = create_school("OSK Kalendarz Pusty Oddzial")
    branch = Branch.objects.create(school=school, name="Mokotów")
    other_branch = Branch.objects.create(school=school, name="Praga")

    clerk_user = create_user("calendar-empty-branch-clerk@example.com")
    clerk = create_membership(
        clerk_user, school, {"canManageLessons": True}, data_scope=SchoolStaffDataScope.BRANCHES
    )
    clerk.branches.set([branch])  # no instructor is assigned to this branch

    other_instructor_user = create_user("calendar-empty-branch-other@example.com")
    other_instructor = create_membership(
        other_instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    other_instructor.branches.set([other_branch])
    category = get_category("B")
    vehicle = create_vehicle(school, category)
    target_start = get_next_available_lesson_start(days_ahead=3)
    enrollment = create_enrollment(
        user=create_user("calendar-empty-branch-student@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        assigned_instructor=other_instructor,
        started_at=date(2026, 1, 10),
        practice_done=2,
        practice_required=30,
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=other_instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.PROPOSED,
        starts_at=target_start,
        ends_at=target_start + timedelta(minutes=90),
        practice_units=1.5,
    )
    client = authenticated_client(clerk_user)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/range/",
        {
            "dateFrom": target_start.date().isoformat(),
            "dateTo": target_start.date().isoformat(),
        },
    )

    assert response.status_code == 200
    assert response.data["instructors"] == []
    assert response.data["events"] == []


def test_branch_office_calendar_hides_learner_and_pickup_of_another_branchs_lesson():
    school = create_school("OSK Kalendarz Dwa Oddzialy")
    branch = Branch.objects.create(school=school, name="Mokotów")
    other_branch = Branch.objects.create(school=school, name="Praga")
    clerk = create_membership(
        create_user("calendar-two-branch-clerk@example.com"),
        school,
        {"canManageLessons": True},
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    clerk.branches.set([branch])
    instructor = create_membership(
        create_user("calendar-two-branch-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    instructor.branches.set([branch, other_branch])
    category = get_category("B")
    vehicle = create_vehicle(school, category)
    target_start = get_next_available_lesson_start(days_ahead=3)

    def lesson_for(last_name, lesson_branch, starts_at, **fields):
        enrollment = create_enrollment(
            user=create_user(
                f"calendar-two-branch-{last_name.lower()}@example.com",
                first_name="Anna",
                last_name=last_name,
            ),
            school=school,
            category="B",
            course_label="Standardowy",
            status="ACTIVE",
            assigned_instructor=instructor,
            started_at=date(2026, 1, 10),
            practice_done=2,
            practice_required=30,
        )
        return create_driving_lesson(
            enrollment=enrollment,
            school=school,
            branch=lesson_branch,
            instructor=instructor,
            vehicle=vehicle,
            category=category,
            starts_at=starts_at,
            **fields,
        )

    here = lesson_for("Bliska", branch, target_start, start_location="ul. Puławska 1")
    there = lesson_for(
        "Daleka", other_branch, target_start + timedelta(hours=2), start_location="ul. Targowa 9"
    )
    cancelled_there = lesson_for(
        "Odwolana",
        other_branch,
        target_start + timedelta(hours=4),
        status=DrivingLessonStatus.CANCELLED,
        cancellation_reason="Kursantka ma grypę",
    )
    # Both are due, so only the branch decides whether the office may close them here.
    due_here = lesson_for("Zalegla", branch, get_past_lesson_start(hours_ago=2))
    due_there = lesson_for("Zaleglaobca", other_branch, get_past_lesson_start(hours_ago=5))
    client = authenticated_client(clerk.user)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/range/",
        {
            "dateFrom": due_there.starts_at.date().isoformat(),
            "dateTo": target_start.date().isoformat(),
            "instructorUuid": str(instructor.user.uuid),
        },
    )

    assert response.status_code == 200
    lessons = {
        event["uuid"]: event for event in response.data["events"] if event["type"] == "lesson"
    }
    assert set(lessons) == {
        str(lesson.uuid) for lesson in (here, there, cancelled_there, due_here, due_there)
    }
    assert lessons[str(here.uuid)]["studentName"] == "Anna Bliska"
    assert lessons[str(here.uuid)]["note"] == "ul. Puławska 1"
    assert lessons[str(due_here.uuid)]["canComplete"] is True
    for lesson in (there, cancelled_there, due_there):
        hidden = lessons[str(lesson.uuid)]
        assert hidden["title"] == hidden["studentName"] == "Kursant poza Twoim zasięgiem"
        assert hidden["note"] == ""
        assert "Standardowy" not in hidden["subtitle"]
        assert hidden["courseEnrollmentUuid"] is None
        assert hidden["canComplete"] is False
    assert lessons[str(there.uuid)]["isBlocking"] is True
    for leaked in ("Daleka", "Odwolana", "Zaleglaobca", "Targowa", "grypę"):
        assert leaked not in str(response.data)


def _create_branch_scoped_slot_fixture():
    school = create_school("OSK Sloty Oddzialy")
    branch = Branch.objects.create(school=school, name="Mokotów")
    other_branch = Branch.objects.create(school=school, name="Praga")

    clerk_user = create_user("slots-branch-clerk@example.com")
    clerk = create_membership(
        clerk_user,
        school,
        {"canManageAvailability": True},
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    clerk.branches.set([branch])

    other_instructor_user = create_user("slots-branch-other@example.com")
    other_instructor = create_membership(
        other_instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    other_instructor.branches.set([other_branch])
    target_date = get_next_available_lesson_start(days_ahead=3).date()
    return school, clerk_user, other_instructor, target_date


def test_branch_scoped_office_can_still_create_bookable_slots_for_its_own_branch():
    """The two regressions above must narrow to the other branch, not to
    every branch: office plus `canManageAvailability`, same branch, still 201."""
    school = create_school("OSK Sloty Oddzialy Wlasny")
    branch = Branch.objects.create(school=school, name="Mokotów")

    clerk_user = create_user("slots-branch-clerk-own@example.com")
    clerk = create_membership(
        clerk_user,
        school,
        {**OFFICE_WORK_PERMISSIONS, "canManageAvailability": True},
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    clerk.branches.set([branch])

    instructor_user = create_user("slots-branch-own-instructor@example.com")
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    instructor.branches.set([branch])
    create_weekly_availability(school, instructor, start=time(8, 0), end=time(18, 0))
    target_date = get_next_available_lesson_start(days_ahead=3).date()
    client = authenticated_client(clerk_user)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/bookable-slots/",
        {
            "instructorUuid": str(instructor.user.uuid),
            "date": target_date.isoformat(),
            "startTime": "13:00",
            "endTime": "14:00",
            "durationMinutes": 60,
        },
        format="json",
    )

    assert response.status_code == 201, response.data


def test_branch_scoped_office_cannot_create_bookable_slots_for_another_branchs_instructor():
    """Security-review regression: `canManageAvailability` alone used to
    reach every instructor's slots; the branch a member is scoped to never
    entered the check (same gap as the calendar picker)."""
    school, clerk_user, other_instructor, target_date = _create_branch_scoped_slot_fixture()
    client = authenticated_client(clerk_user)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/bookable-slots/",
        {
            "instructorUuid": str(other_instructor.user.uuid),
            "date": target_date.isoformat(),
            "startTime": "13:00",
            "endTime": "14:00",
            "durationMinutes": 60,
        },
        format="json",
    )

    assert response.status_code == 403
    assert not InstructorBookableLessonSlot.objects.filter(
        school=school, instructor=other_instructor
    ).exists()


def test_branch_scoped_office_cannot_hide_another_branchs_bookable_slot():
    school, clerk_user, other_instructor, target_date = _create_branch_scoped_slot_fixture()
    slot = create_bookable_lesson_slot(school, other_instructor, date_value=target_date)
    client = authenticated_client(clerk_user)

    response = client.delete(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/bookable-slots/{slot.uuid}/"
    )

    assert response.status_code == 403
    slot.refresh_from_db()
    assert slot.is_active is True


def test_branch_scoped_office_cannot_reschedule_another_branchs_bookable_slot():
    school, clerk_user, other_instructor, target_date = _create_branch_scoped_slot_fixture()
    slot = create_bookable_lesson_slot(school, other_instructor, date_value=target_date)
    client = authenticated_client(clerk_user)

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/bookable-slots/{slot.uuid}/",
        {"startTime": "15:00", "endTime": "16:30"},
        format="json",
    )

    assert response.status_code == 403
    slot.refresh_from_db()
    assert slot.starts_at == time(10, 0)


def test_calendar_range_rejects_too_long_period():
    manager = create_user("calendar-range-manager@example.com")
    school = create_school("OSK Długi Kalendarz")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    date_from = timezone.localdate()
    client = authenticated_client(manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/range/",
        {
            "dateFrom": date_from.isoformat(),
            "dateTo": (date_from + timedelta(days=32)).isoformat(),
        },
    )

    assert response.status_code == 400
    assert "31 dni" in str(response.data)


def test_manager_can_create_bookable_lesson_slots_from_calendar():
    manager, _instructor_user, school, instructor, target_date, _bookable_slot, _lesson = (
        _create_calendar_fixture()
    )
    client = authenticated_client(manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/bookable-slots/",
        {
            "instructorUuid": str(instructor.user.uuid),
            "date": target_date.isoformat(),
            "startTime": "13:00",
            "endTime": "15:00",
            "durationMinutes": 60,
            "note": "Sloty z kalendarza",
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["createdCount"] == 2
    assert [slot["startTime"] for slot in response.data["slots"]] == ["13:00", "14:00"]


def test_bookable_slot_creation_refuses_a_school_closure():
    manager, _instructor_user, school, instructor, target_date, _bookable_slot, _lesson = (
        _create_calendar_fixture()
    )
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=None,
        date=target_date,
        starts_at=time(12, 0),
        ends_at=time(16, 0),
        is_available=False,
    )
    client = authenticated_client(manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/bookable-slots/",
        {
            "instructorUuid": str(instructor.user.uuid),
            "date": target_date.isoformat(),
            "startTime": "13:00",
            "endTime": "15:00",
            "durationMinutes": 60,
        },
        format="json",
    )

    assert response.status_code == 400
    assert "outside_instructor_availability" in str(response.data["codes"])


def test_bookable_slot_creation_rejects_window_with_leftover_time():
    manager, _instructor_user, school, instructor, target_date, _bookable_slot, _lesson = (
        _create_calendar_fixture()
    )
    client = authenticated_client(manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/bookable-slots/",
        {
            "instructorUuid": str(instructor.user.uuid),
            "date": target_date.isoformat(),
            "startTime": "13:00",
            "endTime": "15:30",
            "durationMinutes": 60,
        },
        format="json",
    )

    assert response.status_code == 400
    assert "range_not_divisible_by_slot" in str(response.data["codes"])


def test_bookable_slot_creation_rejects_range_overlapping_existing_slot():
    manager, _instructor_user, school, instructor, target_date, _bookable_slot, _lesson = (
        _create_calendar_fixture()
    )
    client = authenticated_client(manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/bookable-slots/",
        {
            "instructorUuid": str(instructor.user.uuid),
            "date": target_date.isoformat(),
            "startTime": "09:00",
            "endTime": "10:00",
            "durationMinutes": 60,
        },
        format="json",
    )

    assert response.status_code == 400
    assert "slot_conflicts_with_slot" in str(response.data["codes"])
    assert not InstructorBookableLessonSlot.objects.filter(
        school=school,
        instructor=instructor,
        date=target_date,
        starts_at=time(9, 0),
        ends_at=time(10, 0),
        is_active=True,
    ).exists()


def test_school_calendar_range_marks_school_date_exceptions():
    manager, _instructor_user, school, instructor, target_date, _bookable, _lesson = (
        _create_calendar_fixture()
    )
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=None,
        date=target_date,
        starts_at=time(18, 0),
        ends_at=time(20, 0),
        is_available=True,
        note="Dzień otwarty",
    )
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=None,
        date=target_date,
        starts_at=time(6, 0),
        ends_at=time(7, 0),
        is_available=False,
        note="Zamknięte rano",
    )

    client = authenticated_client(manager)
    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/range/",
        {
            "dateFrom": target_date.isoformat(),
            "dateTo": target_date.isoformat(),
            "instructorUuid": str(instructor.user.uuid),
        },
    )

    assert response.status_code == 200
    types = {event["type"] for event in response.data["events"]}
    assert "availability_segment" in types
    # Weekly school hours (08-16) are no longer emitted as a background layer.
    assert "school_availability" not in types

    # The school-level pair resolves like the instructor pair, kept apart by
    # `instructorUuid: null`.
    school_segments = [
        event
        for event in response.data["events"]
        if event["type"] == "availability_segment" and event["instructorUuid"] is None
    ]
    assert len(school_segments) == 2
    extra = next(event for event in school_segments if event["isBlocking"] is False)
    assert extra["title"] == "Dodatkowa dostępność szkoły"
    assert extra["startTime"] == "18:00"
    assert extra["endTime"] == "20:00"

    closed = next(event for event in school_segments if event["isBlocking"] is True)
    assert closed["title"] == "Szkoła niedostępna"
    assert closed["startTime"] == "06:00"
    assert closed["endTime"] == "07:00"


def test_instructor_cannot_hide_another_instructors_bookable_slot():
    manager, instructor_user, school, _instructor, target_date, _bookable_slot, _lesson = (
        _create_calendar_fixture()
    )
    other_user = create_user("calendar-other-instructor@example.com")
    other_instructor = create_membership(
        other_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    other_slot = create_bookable_lesson_slot(
        school,
        other_instructor,
        date_value=target_date,
        start=time(14, 0),
        end=time(15, 0),
    )
    client = authenticated_client(instructor_user)

    response = client.delete(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/bookable-slots/{other_slot.uuid}/"
    )

    assert response.status_code == 403
    other_slot.refresh_from_db()
    assert other_slot.is_active is True

    client = authenticated_client(manager)
    manager_response = client.delete(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/bookable-slots/{other_slot.uuid}/"
    )

    assert manager_response.status_code == 200
    other_slot.refresh_from_db()
    assert other_slot.is_active is False


def _reschedule_url(school, slot):
    return f"/api/v1/schools/memberships/{school.uuid}/calendar/bookable-slots/{slot.uuid}/"


def test_instructor_can_reschedule_own_bookable_slot():
    _manager, instructor_user, school, _instructor, _date, bookable_slot, _lesson = (
        _create_calendar_fixture()
    )
    client = authenticated_client(instructor_user)

    response = client.patch(
        _reschedule_url(school, bookable_slot),
        {"startTime": "13:00", "endTime": "14:30"},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["startTime"] == "13:00"
    assert response.data["endTime"] == "14:30"
    bookable_slot.refresh_from_db()
    assert bookable_slot.starts_at == time(13, 0)
    assert bookable_slot.ends_at == time(14, 30)


def test_reschedule_bookable_slot_resizes_to_valid_duration():
    _manager, instructor_user, school, _instructor, _date, bookable_slot, _lesson = (
        _create_calendar_fixture()
    )
    client = authenticated_client(instructor_user)

    response = client.patch(
        _reschedule_url(school, bookable_slot),
        {"startTime": "08:00", "endTime": "09:00"},
        format="json",
    )

    assert response.status_code == 200
    bookable_slot.refresh_from_db()
    assert bookable_slot.starts_at == time(8, 0)
    assert bookable_slot.ends_at == time(9, 0)


def test_reschedule_bookable_slot_rejects_invalid_duration():
    _manager, instructor_user, school, _instructor, _date, bookable_slot, _lesson = (
        _create_calendar_fixture()
    )
    client = authenticated_client(instructor_user)

    response = client.patch(
        _reschedule_url(school, bookable_slot),
        {"startTime": "13:00", "endTime": "13:45"},
        format="json",
    )

    assert response.status_code == 400
    assert "60, 90 albo 120" in str(response.data)


def test_reschedule_bookable_slot_rejects_overlap_with_lesson():
    _manager, instructor_user, school, _instructor, _date, bookable_slot, _lesson = (
        _create_calendar_fixture()
    )
    client = authenticated_client(instructor_user)

    # Fixture lesson sits at 10:00-11:30 on the target date.
    response = client.patch(
        _reschedule_url(school, bookable_slot),
        {"startTime": "10:00", "endTime": "11:30"},
        format="json",
    )

    assert response.status_code == 400
    assert "slot_conflicts_with_lesson" in str(response.data["codes"])


def test_reschedule_bookable_slot_rejects_range_outside_availability():
    _manager, instructor_user, school, _instructor, _date, bookable_slot, _lesson = (
        _create_calendar_fixture()
    )
    client = authenticated_client(instructor_user)

    # Instructor availability is 08:00-16:00; 06:00-07:30 falls outside it.
    response = client.patch(
        _reschedule_url(school, bookable_slot),
        {"startTime": "06:00", "endTime": "07:30"},
        format="json",
    )

    assert response.status_code == 400
    assert "outside_instructor_availability" in str(response.data["codes"])


def test_reschedule_bookable_slot_rejects_overlap_with_other_slot():
    _manager, instructor_user, school, instructor, target_date, bookable_slot, _lesson = (
        _create_calendar_fixture()
    )
    create_bookable_lesson_slot(
        school,
        instructor,
        date_value=target_date,
        start=time(13, 0),
        end=time(14, 0),
    )
    client = authenticated_client(instructor_user)

    response = client.patch(
        _reschedule_url(school, bookable_slot),
        {"startTime": "13:00", "endTime": "14:30"},
        format="json",
    )

    assert response.status_code == 400
    assert "slot_conflicts_with_slot" in str(response.data["codes"])


def test_reschedule_bookable_slot_rejects_past_slot():
    _manager, instructor_user, school, instructor, _date, _bookable_slot, _lesson = (
        _create_calendar_fixture()
    )
    past_slot = create_bookable_lesson_slot(
        school,
        instructor,
        date_value=timezone.localdate() - timedelta(days=1),
        start=time(8, 0),
        end=time(9, 0),
    )
    client = authenticated_client(instructor_user)

    response = client.patch(
        _reschedule_url(school, past_slot),
        {"startTime": "09:00", "endTime": "10:00"},
        format="json",
    )

    assert response.status_code == 400
    assert "slot_in_past" in str(response.data["codes"])


def test_reschedule_bookable_slot_rejects_hidden_slot():
    _manager, instructor_user, school, instructor, target_date, _bookable_slot, _lesson = (
        _create_calendar_fixture()
    )
    hidden_slot = create_bookable_lesson_slot(
        school,
        instructor,
        date_value=target_date,
        start=time(14, 0),
        end=time(15, 0),
    )
    hidden_slot.is_active = False
    hidden_slot.save(update_fields=["is_active"])
    client = authenticated_client(instructor_user)

    response = client.patch(
        _reschedule_url(school, hidden_slot),
        {"startTime": "13:00", "endTime": "14:00"},
        format="json",
    )

    assert response.status_code == 400
    assert "ukrytego wolnego terminu" in str(response.data)


def test_instructor_cannot_reschedule_another_instructors_slot_but_manager_can():
    manager, instructor_user, school, _instructor, target_date, _bookable_slot, _lesson = (
        _create_calendar_fixture()
    )
    other_user = create_user("calendar-other-reschedule@example.com")
    other_instructor = create_membership(
        other_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, other_instructor, start=time(8, 0), end=time(16, 0))
    other_slot = create_bookable_lesson_slot(
        school,
        other_instructor,
        date_value=target_date,
        start=time(14, 0),
        end=time(15, 0),
    )
    client = authenticated_client(instructor_user)

    forbidden = client.patch(
        _reschedule_url(school, other_slot),
        {"startTime": "09:00", "endTime": "10:00"},
        format="json",
    )

    assert forbidden.status_code == 403
    other_slot.refresh_from_db()
    assert other_slot.starts_at == time(14, 0)

    client = authenticated_client(manager)
    allowed = client.patch(
        _reschedule_url(school, other_slot),
        {"startTime": "09:00", "endTime": "10:00"},
        format="json",
    )

    assert allowed.status_code == 200
    other_slot.refresh_from_db()
    assert other_slot.starts_at == time(9, 0)
    assert other_slot.ends_at == time(10, 0)


def _move_into_the_past(lesson):
    starts_at = get_past_lesson_start(hours_ago=26)
    lesson.starts_at = starts_at
    lesson.ends_at = starts_at + timedelta(minutes=90)
    lesson.status = DrivingLessonStatus.SCHEDULED
    lesson.save(update_fields=["starts_at", "ends_at", "status"])
    return timezone.localtime(starts_at).date()


def _lesson_event(client, school, instructor, day):
    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/range/",
        {
            "dateFrom": day.isoformat(),
            "dateTo": day.isoformat(),
            "instructorUuid": str(instructor.user.uuid),
        },
    )
    assert response.status_code == 200
    return next(event for event in response.data["events"] if event["type"] == "lesson")


def test_school_calendar_marks_a_past_confirmed_lesson_awaiting_entry():
    """The learner already saw "Czeka na wpis"; the school saw a future that had passed."""
    _manager, instructor_user, school, instructor, _date, _slot, lesson = _create_calendar_fixture()
    day = _move_into_the_past(lesson)

    event = _lesson_event(authenticated_client(instructor_user), school, instructor, day)

    assert (event["status"], event["statusLabel"], event["tone"]) == (
        "awaiting_school_confirmation",
        "Czeka na wpis",
        "warning",
    )
    assert event["canComplete"] is True


def test_school_calendar_offers_completion_only_to_who_may_close_the_lesson():
    manager, _instructor_user, school, instructor, target_date, _slot, lesson = (
        _create_calendar_fixture()
    )
    future = _lesson_event(authenticated_client(manager), school, instructor, target_date)
    day = _move_into_the_past(lesson)
    as_manager = _lesson_event(authenticated_client(manager), school, instructor, day)
    SchoolStaffMembership.objects.filter(user=manager, school=school).update(
        permissions={**OWNER_WORK_PERMISSIONS, "canManageLessons": False},
    )
    as_viewer = _lesson_event(authenticated_client(manager), school, instructor, day)

    assert future["canComplete"] is False
    assert as_manager["canComplete"] is True
    assert as_viewer["statusLabel"] == "Czeka na wpis"
    assert as_viewer["canComplete"] is False


def test_calendar_range_tells_who_may_change_each_instructors_slots():
    """Viewing a colleague's calendar stays with the lesson key; changing their slots takes the slot key."""
    from apps.schools.models import SchoolStaffDataScope
    from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS

    _manager, _instructor_user, school, instructor, target_date, _slot, _lesson = (
        _create_calendar_fixture()
    )

    def instructors_seen_by(email, **keys):
        user = create_user(email)
        create_membership(
            user,
            school,
            {**INSTRUCTOR_WORK_PERMISSIONS, "canManageLessons": True, **keys},
            categories=["B"],
            data_scope=SchoolStaffDataScope.SCHOOL,
        )
        response = authenticated_client(user).get(
            f"/api/v1/schools/memberships/{school.uuid}/calendar/range/",
            {
                "dateFrom": target_date.isoformat(),
                "dateTo": target_date.isoformat(),
                "instructorUuid": str(instructor.user.uuid),
            },
        )
        assert response.status_code == 200
        return {row["uuid"]: row["canManageSlots"] for row in response.data["instructors"]}

    assert instructors_seen_by("calendar-lessons-only@example.com") == {
        str(instructor.user.uuid): False
    }
    assert instructors_seen_by(
        "calendar-lessons-and-slots@example.com", canManageAvailability=True
    ) == {str(instructor.user.uuid): True}


def test_a_drive_across_the_repeated_october_hour_lasts_two_hours_in_both_calendars():
    """02:15 summer time to 03:15 winter time reads 02:15-03:15 and lasts 120 minutes."""
    from datetime import datetime

    manager, _instructor_user, school, instructor, _date, _slot, lesson = _create_calendar_fixture()
    lesson.starts_at = datetime.fromisoformat("2026-10-25T02:15:00+02:00")
    lesson.ends_at = datetime.fromisoformat("2026-10-25T03:15:00+01:00")
    lesson.status = DrivingLessonStatus.SCHEDULED
    lesson.save(update_fields=["starts_at", "ends_at", "status", "updated_at"])
    day = {"dateFrom": "2026-10-25", "dateTo": "2026-10-25"}

    school_events = (
        authenticated_client(manager)
        .get(
            f"/api/v1/schools/memberships/{school.uuid}/calendar/range/",
            {**day, "instructorUuid": str(instructor.user.uuid)},
        )
        .data["events"]
    )
    learner_events = (
        authenticated_client(lesson.enrollment.user)
        .get(f"/api/v1/schools/my-courses/{lesson.enrollment.uuid}/calendar/range/", day)
        .data["events"]
    )

    for events in (school_events, learner_events):
        event = next(row for row in events if row["uuid"] == str(lesson.uuid))
        assert (event["startTime"], event["endTime"]) == ("02:15", "03:15")
        assert event["durationMinutes"] == 120
