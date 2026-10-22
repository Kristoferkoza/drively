from datetime import datetime, time, timedelta

import pytest
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.schools.models import InstructorAvailabilitySlot
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, OWNER_WORK_PERMISSIONS
from apps.schools.services.availability import (
    create_availability_date_exception,
    replace_availability_slots,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


def _next_local_date_for_weekday(weekday):
    target_date = timezone.localdate() + timedelta(days=1)
    while target_date.weekday() != weekday:
        target_date += timedelta(days=1)
    return target_date


def _move_lesson_to_date(lesson, date_value, start=time(10, 0)):
    starts_at = timezone.make_aware(datetime.combine(date_value, start))
    lesson.starts_at = starts_at
    lesson.ends_at = starts_at + timedelta(minutes=90)
    lesson.save(update_fields=["starts_at", "ends_at"])


def _empty_weekly_availability():
    return {
        "MONDAY": {"enabled": False, "ranges": []},
        "TUESDAY": {"enabled": False, "ranges": []},
        "WEDNESDAY": {"enabled": False, "ranges": []},
        "THURSDAY": {"enabled": False, "ranges": []},
        "FRIDAY": {"enabled": False, "ranges": []},
        "SATURDAY": {"enabled": False, "ranges": []},
        "SUNDAY": {"enabled": False, "ranges": []},
    }


def test_availability_service_rejects_overlapping_weekly_ranges():
    instructor_user = create_user("availability-service-weekly-overlap@example.com")
    school = create_school("OSK Walidacja Tygodnia")
    membership = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    weekly_availability = _empty_weekly_availability()
    weekly_availability["MONDAY"] = {
        "enabled": True,
        "ranges": [
            {"from": time(9, 0), "to": time(12, 0)},
            {"from": time(11, 30), "to": time(14, 0)},
        ],
    }

    with pytest.raises(ValidationError) as exc_info:
        replace_availability_slots(
            school,
            membership,
            {"weeklyAvailability": weekly_availability},
        )

    assert "weeklyAvailability" in exc_info.value.detail
    assert not InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=membership,
    ).exists()


def test_availability_service_rejects_overlapping_date_exceptions():
    from datetime import date

    instructor_user = create_user("availability-service-date-overlap@example.com")
    school = create_school("OSK Walidacja Wyjątków")
    membership = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=membership,
        date=date(2026, 7, 4),
        starts_at=time(9, 0),
        ends_at=time(12, 0),
        is_available=True,
        note="Dodatkowy termin",
    )

    with pytest.raises(ValidationError) as exc_info:
        create_availability_date_exception(
            school,
            membership,
            {
                "date": date(2026, 7, 4),
                "starts_at": time(11, 30),
                "ends_at": time(14, 0),
                "is_available": False,
                "note": "Niedostępność",
            },
        )

    assert "dateExceptions" in exc_info.value.detail
    assert (
        InstructorAvailabilitySlot.objects.filter(
            school=school,
            instructor=membership,
            date=date(2026, 7, 4),
        ).count()
        == 1
    )


def test_my_instructor_availability_can_be_updated():
    instructor_user = create_user("availability-instructor@example.com")
    school = create_school("OSK Dostępność Instruktora")
    membership = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = authenticated_client(instructor_user)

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
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    instructor = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = authenticated_client(manager)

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
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)
    client = authenticated_client(manager)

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


@pytest.mark.parametrize(
    ("closure_from", "closure_to", "status"),
    [("00:00", "23:59", 400), ("08:00", "16:00", 200)],
    ids=["whole-day", "until-sixteen"],
)
def test_a_school_closure_reaches_a_lesson_after_sixteen_only_when_it_covers_the_day(
    closure_from, closure_to, status
):
    """A closure ending at 16:00 leaves a 16:15 lesson in place; the whole day reaches it."""
    from tests.helpers.schools import create_lesson_fixture

    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    _move_lesson_to_date(lesson, lesson.starts_at.date(), start=time(16, 15))
    manager = create_user("availability-closure-evening@example.com")
    create_membership(manager, school, OWNER_WORK_PERMISSIONS)

    response = authenticated_client(manager).patch(
        f"/api/v1/schools/memberships/{school.uuid}/availability/",
        {
            "dateExceptions": [
                {
                    "date": lesson.starts_at.date().isoformat(),
                    "from": closure_from,
                    "to": closure_to,
                    "isAvailable": False,
                    "note": "Święto",
                }
            ],
        },
        format="json",
    )

    assert response.status_code == status
    assert ("conflicts" in response.data) is (status == 400)


def test_instructor_date_exception_cannot_conflict_with_scheduled_lesson():
    from datetime import timedelta

    from tests.helpers.schools import create_lesson_fixture

    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    client = authenticated_client(instructor_user)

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
    create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = authenticated_client(instructor_user)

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
    client = authenticated_client(instructor_user)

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
    membership = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(
        school,
        membership,
        start=time(9, 0),
        end=time(12, 0),
    )
    client = authenticated_client(instructor_user)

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


def test_my_instructor_date_exception_create_preserves_existing_exceptions():
    from datetime import date, time

    instructor_user = create_user("availability-create-date-exception@example.com")
    school = create_school("OSK Dodawanie Wyjątków")
    membership = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=membership,
        date=date(2026, 7, 4),
        starts_at=time(9, 0),
        ends_at=time(12, 0),
        is_available=True,
        note="Dodatkowy termin",
    )
    client = authenticated_client(instructor_user)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/availability/me/date-exceptions/",
        {
            "date": "2026-07-05",
            "from": "00:00",
            "to": "23:59",
            "isAvailable": False,
            "note": "Urlop",
        },
        format="json",
    )

    assert response.status_code == 200
    assert (
        InstructorAvailabilitySlot.objects.filter(
            school=school,
            instructor=membership,
            date__isnull=False,
        ).count()
        == 2
    )
    assert [item["date"] for item in response.data["dateExceptions"]] == [
        "2026-07-04",
        "2026-07-05",
    ]


def test_my_instructor_unavailable_date_exception_create_rejects_overlapping_lesson():
    from tests.helpers.schools import create_lesson_fixture

    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    local_start = timezone.localtime(lesson.starts_at)
    local_end = timezone.localtime(lesson.ends_at)
    client = authenticated_client(instructor_user)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/availability/me/date-exceptions/",
        {
            "date": local_start.date().isoformat(),
            "from": (local_start - timedelta(minutes=15)).strftime("%H:%M"),
            "to": (local_end + timedelta(minutes=15)).strftime("%H:%M"),
            "isAvailable": False,
            "note": "Urlop instruktora",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "conflicts" in response.data


def test_my_instructor_available_date_exception_create_ignores_unrelated_invalid_lesson():
    from tests.helpers.schools import create_lesson_fixture

    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    unrelated_date = _next_local_date_for_weekday(5)
    target_date = unrelated_date + timedelta(days=2)
    _move_lesson_to_date(lesson, unrelated_date)
    client = authenticated_client(instructor_user)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/availability/me/date-exceptions/",
        {
            "date": target_date.isoformat(),
            "from": "17:00",
            "to": "19:00",
            "isAvailable": True,
            "note": "Dodatkowy termin",
        },
        format="json",
    )

    assert response.status_code == 200
    assert InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor__user=instructor_user,
        date=target_date,
        is_available=True,
    ).exists()


def test_my_instructor_unavailable_date_exception_create_ignores_unrelated_invalid_lesson():
    from tests.helpers.schools import create_lesson_fixture

    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    unrelated_date = _next_local_date_for_weekday(5)
    target_date = unrelated_date + timedelta(days=2)
    _move_lesson_to_date(lesson, unrelated_date)
    client = authenticated_client(instructor_user)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/availability/me/date-exceptions/",
        {
            "date": target_date.isoformat(),
            "from": "00:00",
            "to": "23:59",
            "isAvailable": False,
            "note": "Urlop instruktora",
        },
        format="json",
    )

    assert response.status_code == 200
    assert InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor__user=instructor_user,
        date=target_date,
        is_available=False,
    ).exists()


def test_my_instructor_availability_preview_ignores_unrelated_invalid_lesson():
    from tests.helpers.schools import create_lesson_fixture

    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    unrelated_date = _next_local_date_for_weekday(5)
    target_date = unrelated_date + timedelta(days=2)
    _move_lesson_to_date(lesson, unrelated_date)
    client = authenticated_client(instructor_user)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/availability/me/preview/",
        {
            "dateExceptions": [
                {
                    "date": target_date.isoformat(),
                    "from": "00:00",
                    "to": "23:59",
                    "isAvailable": False,
                    "note": "Urlop instruktora",
                }
            ],
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["hasLessonConflicts"] is False
    assert response.data["conflictingLessons"] == []


def test_my_instructor_date_exception_create_rejects_overlapping_exception():
    from datetime import date, time

    instructor_user = create_user("availability-overlap-date-exception@example.com")
    school = create_school("OSK Nakładające Wyjątki")
    membership = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=membership,
        date=date(2026, 7, 4),
        starts_at=time(9, 0),
        ends_at=time(12, 0),
        is_available=True,
        note="Dodatkowy termin",
    )
    client = authenticated_client(instructor_user)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/availability/me/date-exceptions/",
        {
            "date": "2026-07-04",
            "from": "11:00",
            "to": "13:00",
            "isAvailable": False,
            "note": "Niedostępność",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "04.07.2026" in str(response.data["dateExceptions"])


def test_overlapping_exceptions_in_one_request_name_the_day():
    instructor_user = create_user("availability-overlap-request@example.com")
    school = create_school("OSK Nakładanie W Żądaniu")
    create_membership(instructor_user, school, INSTRUCTOR_WORK_PERMISSIONS, categories=["B"])

    response = authenticated_client(instructor_user).patch(
        f"/api/v1/schools/memberships/{school.uuid}/availability/me/",
        {
            "dateExceptions": [
                {
                    "date": "2026-07-04",
                    "from": "00:00",
                    "to": "23:59",
                    "isAvailable": False,
                    "note": "Urlop",
                },
                {
                    "date": "2026-07-04",
                    "from": "09:00",
                    "to": "12:00",
                    "isAvailable": True,
                    "note": "Dyżur",
                },
            ]
        },
        format="json",
    )

    assert response.status_code == 400
    assert "04.07.2026" in str(response.data["dateExceptions"])


def test_preview_of_overlapping_exceptions_carries_the_overlap_code():
    instructor_user = create_user("availability-overlap-preview@example.com")
    school = create_school("OSK Nakładanie W Podglądzie")
    create_membership(instructor_user, school, INSTRUCTOR_WORK_PERMISSIONS, categories=["B"])

    response = authenticated_client(instructor_user).post(
        f"/api/v1/schools/memberships/{school.uuid}/availability/me/preview/",
        {
            "dateExceptions": [
                {
                    "date": "2026-07-04",
                    "from": "09:00",
                    "to": "12:00",
                    "isAvailable": True,
                    "note": "Dyżur",
                },
                {
                    "date": "2026-07-04",
                    "from": "11:00",
                    "to": "13:00",
                    "isAvailable": True,
                    "note": "Dodatkowy termin",
                },
            ]
        },
        format="json",
    )

    assert response.status_code == 400
    # The web editor recognises this refusal by its code, never by its wording.
    assert "availability_overlap" in str(response.data["codes"])


def test_my_instructor_date_exception_can_be_deleted_without_replacing_others():
    from datetime import date, time

    instructor_user = create_user("availability-delete-date-exception@example.com")
    school = create_school("OSK Usuwanie Wyjątków")
    membership = create_membership(
        instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    removed_slot = InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=membership,
        date=date(2026, 7, 4),
        starts_at=time(9, 0),
        ends_at=time(12, 0),
        is_available=True,
        note="Dodatkowy termin",
    )
    kept_slot = InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=membership,
        date=date(2026, 7, 5),
        starts_at=time(0, 0),
        ends_at=time(23, 59),
        is_available=False,
        note="Urlop",
    )
    client = authenticated_client(instructor_user)

    response = client.delete(
        f"/api/v1/schools/memberships/{school.uuid}/availability/me/"
        f"date-exceptions/{removed_slot.uuid}/",
        format="json",
    )

    assert response.status_code == 200
    assert not InstructorAvailabilitySlot.objects.filter(id=removed_slot.id).exists()
    assert InstructorAvailabilitySlot.objects.filter(id=kept_slot.id).exists()
    assert [item["uuid"] for item in response.data["dateExceptions"]] == [str(kept_slot.uuid)]


def test_my_instructor_availability_preview_reports_conflict_after_extra_slot_removal():
    from datetime import datetime, time, timedelta

    from django.utils import timezone

    from tests.helpers.schools import create_lesson_fixture

    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    lesson_date = timezone.localdate() + timedelta(days=1)
    while lesson_date.weekday() != 5:
        lesson_date += timedelta(days=1)
    lesson_start = timezone.make_aware(datetime.combine(lesson_date, time(10, 0)))
    lesson.starts_at = lesson_start
    lesson.ends_at = lesson_start + timedelta(minutes=90)
    lesson.save(update_fields=["starts_at", "ends_at"])
    extra_slot = InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=instructor,
        date=lesson_date,
        starts_at=time(9, 0),
        ends_at=time(12, 0),
        is_available=True,
        note="Dodatkowy termin",
    )
    client = authenticated_client(instructor_user)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/availability/me/preview/",
        {"dateExceptions": []},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["hasLessonConflicts"] is True
    assert response.data["conflictingLessonsCount"] == 1
    assert response.data["conflictingLessons"][0]["uuid"] == str(lesson.uuid)
    assert InstructorAvailabilitySlot.objects.filter(id=extra_slot.id).exists()


def test_my_instructor_date_exception_delete_rejects_if_lesson_depends_on_extra_availability():
    from datetime import datetime, time, timedelta

    from django.utils import timezone

    from tests.helpers.schools import create_lesson_fixture

    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    lesson_date = timezone.localdate() + timedelta(days=1)
    while lesson_date.weekday() != 5:
        lesson_date += timedelta(days=1)
    lesson_start = timezone.make_aware(datetime.combine(lesson_date, time(10, 0)))
    lesson.starts_at = lesson_start
    lesson.ends_at = lesson_start + timedelta(minutes=90)
    lesson.save(update_fields=["starts_at", "ends_at"])
    extra_slot = InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=instructor,
        date=lesson_date,
        starts_at=time(9, 0),
        ends_at=time(12, 0),
        is_available=True,
        note="Dodatkowy termin",
    )
    client = authenticated_client(instructor_user)

    response = client.delete(
        f"/api/v1/schools/memberships/{school.uuid}/availability/me/"
        f"date-exceptions/{extra_slot.uuid}/",
        format="json",
    )

    assert response.status_code == 400
    assert "conflicts" in response.data
    assert InstructorAvailabilitySlot.objects.filter(id=extra_slot.id).exists()


def test_weekly_availability_change_ignores_lesson_already_outside_grafik():
    from tests.helpers.schools import create_lesson_fixture

    _student, _instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    # Lesson outside the schedule: Saturday, while the instructor works only
    # Mon-Fri (fixture).
    saturday = _next_local_date_for_weekday(5)
    _move_lesson_to_date(lesson, saturday, start=time(16, 30))

    weekly = _empty_weekly_availability()
    # The weekly change concerns Monday - the Saturday lesson is unrelated.
    weekly["MONDAY"] = {
        "enabled": True,
        "ranges": [{"from": time(8, 0), "to": time(12, 0)}],
    }

    # It must not raise a conflict for a lesson that was outside the schedule
    # anyway (changing a different day does not break it).
    replace_availability_slots(school, instructor, {"weeklyAvailability": weekly})

    assert InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=instructor,
        weekday=0,
        is_available=True,
    ).exists()


def test_weekly_availability_change_still_flags_lesson_it_breaks():
    from tests.helpers.schools import create_lesson_fixture

    _student, _instructor_user, school, _enrollment, instructor, _lesson = create_lesson_fixture()
    # The fixture lesson falls within the schedule (Mon-Fri 08-18, next day 10:00).
    # Disabling the whole schedule pushes it outside availability -> conflict.
    weekly = _empty_weekly_availability()

    with pytest.raises(ValidationError):
        replace_availability_slots(school, instructor, {"weeklyAvailability": weekly})
