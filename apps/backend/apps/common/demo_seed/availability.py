from datetime import date, time, timedelta

from django.utils import timezone

from apps.schools.models import InstructorAvailabilitySlot, InstructorBookableLessonSlot

from .registry import clear_scenario_model, register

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
    "owner": {
        0: [("09:00", "13:00")],
        1: [("12:00", "17:00")],
        4: [("09:00", "15:00")],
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
    "instructor_two_schools": {
        0: [("13:00", "19:00")],
        2: [("09:00", "13:00")],
        4: [("14:00", "20:00")],
    },
}

DEMO_LESSON_PROPOSAL_SLOT_OFFSET_DAYS = 2
DEMO_STUDENT_BOOKING_SLOT_OFFSET_DAYS = 8
DEMO_SLOT_GENERATOR_SHOWCASE_OFFSET_DAYS = 12


def get_demo_slot_date(now, *, offset_days: int):
    return timezone.localtime(now + timedelta(days=offset_days)).date()


def get_demo_lesson_proposal_slot_date(now):
    return get_demo_slot_date(
        now,
        offset_days=DEMO_LESSON_PROPOSAL_SLOT_OFFSET_DAYS,
    )


def get_demo_student_booking_slot_date(now):
    return get_demo_slot_date(
        now,
        offset_days=DEMO_STUDENT_BOOKING_SLOT_OFFSET_DAYS,
    )


def get_demo_slot_generator_showcase_start_date(now):
    return get_demo_slot_date(
        now,
        offset_days=DEMO_SLOT_GENERATOR_SHOWCASE_OFFSET_DAYS,
    )


SECONDARY_SCHOOL_WEEKLY_SLOTS = {
    "instructor_two_schools_bulwar": {
        1: [("17:00", "21:00")],
        3: [("17:00", "21:00")],
        6: [("09:00", "14:00")],
    },
}


def parse_time(value: str) -> time:
    return time.fromisoformat(value)


def create_weekly_slots(
    *, school, instructor, weekly_slots, note: str = "", scenario_key: str = ""
):
    for weekday, ranges in weekly_slots.items():
        for starts_at, ends_at in ranges:
            slot = InstructorAvailabilitySlot.objects.create(
                school=school,
                instructor=instructor,
                weekday=weekday,
                starts_at=parse_time(starts_at),
                ends_at=parse_time(ends_at),
                is_available=True,
                note=note,
            )
            if scenario_key:
                register(scenario_key, slot)


def create_date_exception(
    *,
    school,
    instructor,
    value: date,
    starts_at: str,
    ends_at: str,
    note: str,
    is_available: bool = False,
    scenario_key: str = "",
):
    slot = InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=instructor,
        date=value,
        starts_at=parse_time(starts_at),
        ends_at=parse_time(ends_at),
        is_available=is_available,
        note=note,
    )
    if scenario_key:
        register(scenario_key, slot)


def create_bookable_slot(
    *,
    school,
    instructor,
    value: date,
    starts_at: str,
    ends_at: str,
    note: str,
):
    InstructorBookableLessonSlot.objects.create(
        school=school,
        instructor=instructor,
        date=value,
        starts_at=parse_time(starts_at),
        ends_at=parse_time(ends_at),
        note=note,
    )


def create_demo_slot_generator_showcase(*, school, memberships, now):
    start_date = get_demo_slot_generator_showcase_start_date(now)

    instructor_date = start_date
    create_date_exception(
        school=school,
        instructor=memberships["instructor"],
        value=instructor_date,
        starts_at="07:00",
        ends_at="11:30",
        note=(
            "Demo generatora: poranny dyżur poza godzinami szkoły, "
            "oparty wyłącznie o dostępność instruktora."
        ),
        is_available=True,
    )
    for starts_at, ends_at in (("07:00", "08:30"), ("08:30", "10:00")):
        create_bookable_slot(
            school=school,
            instructor=memberships["instructor"],
            value=instructor_date,
            starts_at=starts_at,
            ends_at=ends_at,
            note="Demo generatora: wolny slot do zastąpienia w trybie nadpisywania.",
        )

    manager_date = start_date + timedelta(days=1)
    create_date_exception(
        school=school,
        instructor=memberships["manager"],
        value=manager_date,
        starts_at="08:00",
        ends_at="12:00",
        note="Demo generatora: krótkie godzinne sloty kierownika szkolenia.",
        is_available=True,
    )
    for starts_at, ends_at in (
        ("08:00", "09:00"),
        ("09:00", "10:00"),
        ("10:00", "11:00"),
    ):
        create_bookable_slot(
            school=school,
            instructor=memberships["manager"],
            value=manager_date,
            starts_at=starts_at,
            ends_at=ends_at,
            note="Demo generatora: godzinny wolny slot kierownika.",
        )

    mobile_instructor_date = start_date + timedelta(days=2)
    create_date_exception(
        school=school,
        instructor=memberships["instructor_two_schools"],
        value=mobile_instructor_date,
        starts_at="14:00",
        ends_at="20:00",
        note="Demo generatora: długie bloki jazd doszkalających instruktora mobilnego.",
        is_available=True,
    )
    for starts_at, ends_at in (("14:00", "16:00"), ("16:00", "18:00")):
        create_bookable_slot(
            school=school,
            instructor=memberships["instructor_two_schools"],
            value=mobile_instructor_date,
            starts_at=starts_at,
            ends_at=ends_at,
            note="Demo generatora: dwugodzinny wolny slot do zastąpienia.",
        )


def create_demo_availability(
    *, school, memberships, now, scenario_key: str = "", presentation: bool = False
):
    InstructorAvailabilitySlot.objects.filter(school=school).delete()
    InstructorBookableLessonSlot.objects.filter(school=school).delete()
    InstructorAvailabilitySlot.objects.filter(
        school=memberships["instructor_two_schools_bulwar"].school,
        instructor=memberships["instructor_two_schools_bulwar"],
    ).delete()

    # The slots are deleted and recreated on every call, so the registry rows of
    # a previous run are purged before the fresh ones are registered.
    if scenario_key:
        clear_scenario_model(scenario_key, InstructorAvailabilitySlot)

    create_weekly_slots(
        school=school,
        instructor=None,
        weekly_slots=SCHOOL_WEEKLY_SLOTS,
        note="Godziny pracy biura i placu manewrowego.",
        scenario_key=scenario_key,
    )

    create_date_exception(
        school=school,
        instructor=None,
        value=(now + timedelta(days=10)).date(),
        starts_at="08:00",
        ends_at="18:00",
        note="Zamknięte biuro - szkolenie zespołu.",
        scenario_key=scenario_key,
    )
    create_date_exception(
        school=school,
        instructor=None,
        value=get_demo_lesson_proposal_slot_date(now),
        starts_at="18:00",
        ends_at="20:00",
        note="Demo: okno na propozycję jazdy do potwierdzenia przez kursanta.",
        is_available=True,
        scenario_key=scenario_key,
    )
    create_date_exception(
        school=school,
        instructor=None,
        value=get_demo_student_booking_slot_date(now),
        starts_at="08:00",
        ends_at="10:00",
        note="Demo: gwarantowany slot do samodzielnej rezerwacji jazdy.",
        is_available=True,
        scenario_key=scenario_key,
    )

    for membership_key, weekly_slots in INSTRUCTOR_WEEKLY_SLOTS.items():
        # A presentation's learner has no school role, so no hours to keep.
        membership = memberships.get(membership_key)
        if membership is None:
            continue
        create_weekly_slots(
            school=membership.school,
            instructor=membership,
            weekly_slots=weekly_slots,
            note="Stała dostępność w godzinach pracy szkoły.",
        )

    for membership_key, weekly_slots in SECONDARY_SCHOOL_WEEKLY_SLOTS.items():
        membership = memberships[membership_key]
        create_weekly_slots(
            school=membership.school,
            instructor=membership,
            weekly_slots=weekly_slots,
            note="Dyżur instruktora współpracującego w drugiej szkole.",
        )

    create_date_exception(
        school=school,
        instructor=memberships["instructor"],
        value=(now + timedelta(days=6)).date(),
        starts_at="09:00",
        ends_at="13:00",
        note="Urlop instruktora - termin niedostępny do zapisów.",
    )
    # These exceptions keep the bookable slot below reservable, so they take the
    # slot's own local date: anchoring them to the raw UTC date drifts a day
    # earlier between UTC and local midnight and lands on another weekday.
    booking_slot_date = get_demo_student_booking_slot_date(now)
    create_date_exception(
        school=school,
        instructor=memberships["instructor"],
        value=booking_slot_date,
        starts_at="08:00",
        ends_at="10:00",
        note="Dodatkowy termin po odjęciu standardowego grafiku.",
        is_available=True,
    )
    create_date_exception(
        school=school,
        instructor=memberships["instructor"],
        value=booking_slot_date,
        starts_at="13:00",
        ends_at="15:00",
        note="Dodatkowy termin po odjęciu standardowego grafiku.",
        is_available=True,
    )

    create_bookable_slot(
        school=school,
        instructor=memberships["instructor"],
        value=booking_slot_date,
        starts_at="08:00",
        ends_at="09:30",
        note="Demo: przygotowany slot do samodzielnej rezerwacji jazdy.",
    )
    create_date_exception(
        school=school,
        instructor=memberships["manager"],
        value=(now + timedelta(days=9)).date(),
        starts_at="17:00",
        ends_at="19:00",
        note="Dodatkowy popołudniowy dyżur dla kursantów przed egzaminem.",
        is_available=True,
    )
    create_date_exception(
        school=school,
        instructor=memberships["instructor_two_schools"],
        value=get_demo_lesson_proposal_slot_date(now),
        starts_at="18:00",
        ends_at="20:00",
        note="Demo: instruktor wysyła kursantowi propozycję terminu jazdy.",
        is_available=True,
    )
    create_date_exception(
        school=school,
        instructor=memberships["instructor_two_schools"],
        value=(now + timedelta(days=3)).date(),
        starts_at="17:00",
        ends_at="20:00",
        note="Dyżur przeniesiony do OSK Bulwar.",
    )

    create_demo_slot_generator_showcase(
        school=school,
        memberships=memberships,
        now=now,
    )
    # The panel shows a slot's note to the school; these explain the seed, not the slot.
    if presentation:
        for model in (InstructorAvailabilitySlot, InstructorBookableLessonSlot):
            model.objects.filter(school=school, note__startswith="Demo").update(note="")
