import pytest
from rest_framework.test import APIClient

from apps.schools.models import InstructorAvailabilitySlot, SchoolStaffMembership
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db


def test_my_instructor_availability_can_be_updated():
    instructor_user = create_user("availability-instructor@example.com")
    school = create_school("OSK Dostępność Instruktora")
    membership = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = APIClient()
    client.force_authenticate(user=instructor_user)

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/availability/me/",
        {
            "weeklyAvailability": {
                "MONDAY": {
                    "enabled": True,
                    "ranges": [{"from": "09:00", "to": "15:00"}],
                },
                "TUESDAY": {"enabled": False, "ranges": []},
                "WEDNESDAY": {"enabled": False, "ranges": []},
                "THURSDAY": {"enabled": False, "ranges": []},
                "FRIDAY": {"enabled": False, "ranges": []},
                "SATURDAY": {"enabled": False, "ranges": []},
                "SUNDAY": {"enabled": False, "ranges": []},
            },
            "dateExceptions": [
                {
                    "date": "2026-06-01",
                    "from": "00:00",
                    "to": "23:59",
                    "isAvailable": False,
                    "note": "Urlop",
                }
            ],
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["weeklyAvailability"]["MONDAY"] == {
        "enabled": True,
        "ranges": [{"from": "09:00", "to": "15:00"}],
    }
    assert response.data["dateExceptions"][0]["note"] == "Urlop"
    assert (
        InstructorAvailabilitySlot.objects.filter(
            school=school,
            instructor=membership,
        ).count()
        == 2
    )


def test_manager_can_update_instructor_availability():
    manager = create_user("availability-manager@example.com")
    instructor_user = create_user("availability-managed-instructor@example.com")
    school = create_school("OSK Dostępność Kadry")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    instructor = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/"
        f"availability/instructors/{instructor.user.uuid}/",
        {
            "weeklyAvailability": {
                "MONDAY": {
                    "enabled": True,
                    "ranges": [{"from": "10:00", "to": "14:00"}],
                },
                "TUESDAY": {"enabled": False, "ranges": []},
                "WEDNESDAY": {"enabled": False, "ranges": []},
                "THURSDAY": {"enabled": False, "ranges": []},
                "FRIDAY": {"enabled": False, "ranges": []},
                "SATURDAY": {"enabled": False, "ranges": []},
                "SUNDAY": {"enabled": False, "ranges": []},
            },
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["weeklyAvailability"]["MONDAY"] == {
        "enabled": True,
        "ranges": [{"from": "10:00", "to": "14:00"}],
    }
    assert InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=instructor,
        weekday=0,
    ).exists()


def test_school_date_exception_cannot_conflict_with_scheduled_lesson():
    from datetime import timedelta

    from tests.helpers.schools import create_lesson_fixture

    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("availability-school-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/availability/",
        {
            "dateExceptions": [
                {
                    "date": lesson.starts_at.date().isoformat(),
                    "from": (lesson.starts_at - timedelta(minutes=15)).strftime("%H:%M"),
                    "to": (lesson.ends_at + timedelta(minutes=15)).strftime("%H:%M"),
                    "isAvailable": False,
                    "note": "Zamknięcie szkoły",
                }
            ],
        },
        format="json",
    )

    assert response.status_code == 400
    assert "conflicts" in response.data


def test_instructor_date_exception_cannot_conflict_with_scheduled_lesson():
    from datetime import timedelta

    from tests.helpers.schools import create_lesson_fixture

    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    client = APIClient()
    client.force_authenticate(user=instructor_user)

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/availability/me/",
        {
            "dateExceptions": [
                {
                    "date": lesson.starts_at.date().isoformat(),
                    "from": (lesson.starts_at - timedelta(minutes=15)).strftime("%H:%M"),
                    "to": (lesson.ends_at + timedelta(minutes=15)).strftime("%H:%M"),
                    "isAvailable": False,
                    "note": "Urlop instruktora",
                }
            ],
        },
        format="json",
    )

    assert response.status_code == 400
    assert "conflicts" in response.data


def test_instructor_date_exception_can_add_available_range():
    from datetime import date

    instructor_user = create_user("availability-extra-date@example.com")
    school = create_school("OSK Dodatkowy Termin")
    SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = APIClient()
    client.force_authenticate(user=instructor_user)

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/availability/me/",
        {
            "dateExceptions": [
                {
                    "date": "2026-07-04",
                    "from": "09:00",
                    "to": "12:00",
                    "isAvailable": True,
                    "note": "Dodatkowy dyżur",
                }
            ],
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["dateExceptions"][0]["isAvailable"] is True
    assert InstructorAvailabilitySlot.objects.filter(
        school=school,
        date=date(2026, 7, 4),
        is_available=True,
    ).exists()


def test_my_instructor_availability_preview_reports_lesson_conflicts():
    from datetime import timedelta

    from tests.helpers.schools import create_lesson_fixture

    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    client = APIClient()
    client.force_authenticate(user=instructor_user)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/availability/me/preview/",
        {
            "dateExceptions": [
                {
                    "date": lesson.starts_at.date().isoformat(),
                    "from": (lesson.starts_at - timedelta(minutes=15)).strftime("%H:%M"),
                    "to": (lesson.ends_at + timedelta(minutes=15)).strftime("%H:%M"),
                    "isAvailable": False,
                    "note": "Urlop instruktora",
                }
            ],
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["hasLessonConflicts"] is True
    assert response.data["conflictingLessonsCount"] == 1
    assert response.data["conflictingLessons"][0]["uuid"] == str(lesson.uuid)
    assert response.data["conflictingLessons"][0]["studentName"] == "Lena Kursantka"
    assert not InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor__user=instructor_user,
        note="Urlop instruktora",
    ).exists()


def test_my_instructor_availability_preview_suggests_extra_range_after_weekly_overlap():
    from datetime import date, time

    from tests.helpers.schools import create_weekly_availability

    instructor_user = create_user("availability-preview-extra@example.com")
    school = create_school("OSK Preview Dodatkowy Termin")
    membership = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(
        school,
        membership,
        start=time(9, 0),
        end=time(12, 0),
    )
    client = APIClient()
    client.force_authenticate(user=instructor_user)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/availability/me/preview/",
        {
            "dateExceptions": [
                {
                    "date": date(2026, 6, 1).isoformat(),
                    "from": "10:00",
                    "to": "14:00",
                    "isAvailable": True,
                    "note": "Dodatkowy termin",
                }
            ],
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["hasLessonConflicts"] is False
    assert response.data["extraAvailabilityOverlaps"] == [
        {
            "date": "2026-06-01",
            "requestedRange": {"from": "10:00", "to": "14:00"},
            "overlappingWeeklyRanges": [{"from": "09:00", "to": "12:00"}],
            "suggestedRanges": [{"from": "12:00", "to": "14:00"}],
            "isFullyCovered": False,
        }
    ]
