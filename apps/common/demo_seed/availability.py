from datetime import date, time, timedelta

from apps.schools.models import InstructorAvailabilitySlot


SCHOOL_WEEKLY_SLOTS = {
    "auto_start": {
        0: [("08:00", "12:00"), ("13:00", "18:00")],
        1: [("08:00", "12:00"), ("13:00", "18:00")],
        2: [("08:00", "12:00"), ("13:00", "18:00")],
        3: [("08:00", "12:00"), ("13:00", "18:00")],
        4: [("08:00", "12:00"), ("13:00", "17:00")],
        5: [("09:00", "13:00")],
    },
    "v_max": {
        0: [("07:00", "12:00"), ("13:00", "20:00")],
        1: [("07:00", "12:00"), ("13:00", "20:00")],
        2: [("07:00", "12:00"), ("13:00", "20:00")],
        3: [("07:00", "12:00"), ("13:00", "20:00")],
        4: [("07:00", "12:00"), ("13:00", "19:00")],
        5: [("08:00", "15:00")],
    },
}

INSTRUCTOR_WEEKLY_SLOTS = {
    "student_auto": {
        0: [("09:00", "13:00")],
        2: [("14:00", "18:00")],
        4: [("09:00", "15:00")],
    },
    "instructor_auto": {
        1: [("08:00", "12:00"), ("13:00", "17:00")],
        3: [("10:00", "14:00"), ("15:00", "19:00")],
        5: [("09:00", "13:00")],
    },
    "student_vmax": {
        0: [("08:00", "12:00"), ("16:00", "20:00")],
        2: [("08:00", "12:00"), ("16:00", "20:00")],
        4: [("08:00", "14:00")],
    },
    "manager_vmax": {
        1: [("07:00", "11:00"), ("13:00", "17:00")],
        3: [("07:00", "11:00"), ("13:00", "17:00")],
        5: [("08:00", "15:00")],
    },
}


def parse_time(value: str) -> time:
    return time.fromisoformat(value)


def create_weekly_slots(*, school, instructor, weekly_slots, note: str = ""):
    for weekday, ranges in weekly_slots.items():
        for starts_at, ends_at in ranges:
            InstructorAvailabilitySlot.objects.create(
                school=school,
                instructor=instructor,
                weekday=weekday,
                starts_at=parse_time(starts_at),
                ends_at=parse_time(ends_at),
                is_available=True,
                note=note,
            )


def create_date_exception(*, school, instructor, value: date, starts_at: str, ends_at: str, note: str):
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=instructor,
        date=value,
        starts_at=parse_time(starts_at),
        ends_at=parse_time(ends_at),
        is_available=False,
        note=note,
    )


def create_demo_availability(*, auto_start, v_max, memberships, now):
    InstructorAvailabilitySlot.objects.filter(school__in=[auto_start, v_max]).delete()

    create_weekly_slots(
        school=auto_start,
        instructor=None,
        weekly_slots=SCHOOL_WEEKLY_SLOTS["auto_start"],
        note="Godziny pracy biura i placu manewrowego.",
    )
    create_weekly_slots(
        school=v_max,
        instructor=None,
        weekly_slots=SCHOOL_WEEKLY_SLOTS["v_max"],
        note="Godziny pracy biura, placu i jazd szkoleniowych.",
    )

    create_date_exception(
        school=auto_start,
        instructor=None,
        value=(now + timedelta(days=10)).date(),
        starts_at="08:00",
        ends_at="18:00",
        note="Zamknięte biuro - szkolenie zespołu.",
    )
    create_date_exception(
        school=v_max,
        instructor=None,
        value=(now + timedelta(days=14)).date(),
        starts_at="07:00",
        ends_at="20:00",
        note="Serwis placu manewrowego.",
    )

    for membership_key, weekly_slots in INSTRUCTOR_WEEKLY_SLOTS.items():
        membership = memberships[membership_key]
        create_weekly_slots(
            school=membership.school,
            instructor=membership,
            weekly_slots=weekly_slots,
            note="Stała dostępność instruktora w seedzie demo.",
        )
