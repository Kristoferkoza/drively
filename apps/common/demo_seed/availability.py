from datetime import date, time, timedelta

from apps.schools.models import InstructorAvailabilitySlot

SCHOOL_WEEKLY_SLOTS = {
    0: [("08:00", "12:00"), ("13:00", "18:00")],
    1: [("08:00", "12:00"), ("13:00", "18:00")],
    2: [("08:00", "12:00"), ("13:00", "18:00")],
    3: [("08:00", "12:00"), ("13:00", "18:00")],
    4: [("08:00", "12:00"), ("13:00", "17:00")],
    5: [("09:00", "13:00")],
}

INSTRUCTOR_WEEKLY_SLOTS = {
    "student": {
        0: [("08:00", "12:00"), ("16:00", "20:00")],
        2: [("08:00", "12:00"), ("16:00", "20:00")],
        4: [("08:00", "14:00")],
    },
    "manager": {
        1: [("07:00", "11:00"), ("13:00", "17:00")],
        3: [("07:00", "11:00"), ("13:00", "17:00")],
        5: [("08:00", "15:00")],
    },
    "instructor": {
        1: [("08:00", "12:00"), ("13:00", "17:00")],
        3: [("10:00", "14:00"), ("15:00", "19:00")],
        5: [("09:00", "13:00")],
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


def create_demo_availability(*, school, memberships, now):
    InstructorAvailabilitySlot.objects.filter(school=school).delete()

    create_weekly_slots(
        school=school,
        instructor=None,
        weekly_slots=SCHOOL_WEEKLY_SLOTS,
        note="Godziny pracy biura i placu manewrowego.",
    )

    create_date_exception(
        school=school,
        instructor=None,
        value=(now + timedelta(days=10)).date(),
        starts_at="08:00",
        ends_at="18:00",
        note="Zamknięte biuro - szkolenie zespołu.",
    )

    for membership_key, weekly_slots in INSTRUCTOR_WEEKLY_SLOTS.items():
        membership = memberships[membership_key]
        create_weekly_slots(
            school=membership.school,
            instructor=membership,
            weekly_slots=weekly_slots,
            note="Stała dostępność instruktora w seedzie demo.",
        )
