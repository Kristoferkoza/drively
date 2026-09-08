import os
from datetime import date

from apps.common.brand import DEMO_EMAIL_DOMAIN
from apps.schools.models import VehicleTransmission

# Deterministic seeds. The people/week-plan draws use one stream; the per-lesson
# choices (status, topic, documentation) use a separate independent stream.
DEMO_BACKGROUND_RNG_SEED = 20260702
DEMO_BACKGROUND_LESSON_SEED = 20260703

# L26-DATA-07: a large, multi-month demo school. 12 instructors and 90 students
# sit inside the target 10-15 / 80-120 ranges. The per-instructor category and
# weekly-pattern lists are indexed modulo their length, so these counts no longer
# have to match the list sizes.
BACKGROUND_INSTRUCTOR_COUNT = 12
BACKGROUND_STUDENT_COUNT = 90

# L26-DATA-10: the roster size is a seeding profile, not a product constant.
# A demo school of 90 students never shows what a list, a counter or a paginated
# panel does at ten times that, and "works with the seed" was the only volume
# anyone had ever seen. `seed_demo_data --students N` raises it.
#
# Read from the environment rather than threaded through four call layers,
# because every one of those layers would gain a parameter it has no opinion
# about. The default is the constant above, so a test importing
# `BACKGROUND_STUDENT_COUNT` keeps asserting the exact number it always did.
BACKGROUND_STUDENT_COUNT_ENV = "DEMO_BACKGROUND_STUDENTS"
BACKGROUND_INSTRUCTOR_COUNT_ENV = "DEMO_BACKGROUND_INSTRUCTORS"

# Personas are pinned to fixed roster indices below (unassigned, suspended, low
# availability, on leave). A roster smaller than the largest of them would drop
# the persona silently and leave a panel filter empty for a reason nobody could
# see, so the floor is the largest index plus one rather than 1.
MIN_BACKGROUND_STUDENTS = 32
MIN_BACKGROUND_INSTRUCTORS = 6


def _resolved_count(variable: str, default: int, minimum: int) -> int:
    raw = os.environ.get(variable, "").strip()
    if not raw:
        return default
    try:
        value = int(raw)
    except ValueError as error:
        raise ValueError(f"{variable} must be an integer, got {raw!r}") from error
    if value < minimum:
        raise ValueError(
            f"{variable}={value} is below {minimum}: the seed pins demo personas to "
            "fixed roster indices, and a smaller roster would drop them without "
            "saying so."
        )
    return value


def background_student_count() -> int:
    return _resolved_count(
        BACKGROUND_STUDENT_COUNT_ENV, BACKGROUND_STUDENT_COUNT, MIN_BACKGROUND_STUDENTS
    )


def background_instructor_count() -> int:
    return _resolved_count(
        BACKGROUND_INSTRUCTOR_COUNT_ENV,
        BACKGROUND_INSTRUCTOR_COUNT,
        MIN_BACKGROUND_INSTRUCTORS,
    )


def assert_background_roster_fits_names() -> None:
    """Refuse a roster larger than the name pools before any of it is written.

    `background_person_name` raises on the first index it cannot name, but by
    then the seed is minutes in and inside its own transaction, so the whole
    run rolls back and the operator gets an exception instead of a school.
    Called once the roster size is known, this says the same thing in the first
    second (QA-41 review).
    """
    people = background_instructor_count() + background_student_count()
    if people > BACKGROUND_NAME_CAPACITY:
        raise ValueError(
            f"a roster of {people} people (instructors plus students) is past the "
            f"{BACKGROUND_NAME_CAPACITY} distinct names the demo pools hold. Two demo "
            "people would carry the same name, which is the defect QA-41 fixed, so "
            "add first names or surnames in this module before seeding this many."
        )


# Rolling window: 12 weeks back and 12 weeks forward around "now".
BACKGROUND_WINDOW_WEEKS = 12
BACKGROUND_TOTAL_WEEKS = BACKGROUND_WINDOW_WEEKS * 2

LESSON_DURATION_MINUTES = 90

# Volume floor asserted by tests. Scales with BACKGROUND_STUDENT_COUNT; at 90
# students expected realised volume is well over 1000.
BACKGROUND_LESSON_MINIMUM = 900

# Per-student activity used by the scheduler week-plan (drawn deterministically).
STUDENT_ACTIVE_LEN_RANGE = (10, 20)  # weeks the student is enrolled/active
STUDENT_WEEKLY_PROB_RANGE = (0.80, 1.00)  # chance of a lesson in an active week

# Student indices (0-based, out of BACKGROUND_STUDENT_COUNT) forced into a
# "waiting for an instructor" persona: no assigned instructor and no lessons
# yet. Keeps the school-panel `instructor=unassigned` filter non-empty.
BACKGROUND_UNASSIGNED_INSTRUCTOR_STUDENT_INDICES = frozenset({3, 19, 31})

# Student indices forced into a suspended-course persona regardless of the
# time-based ACTIVE/INACTIVE computation. Keeps `status=SUSPENDED` non-empty.
BACKGROUND_SUSPENDED_STUDENT_INDICES = frozenset({7, 23})

# Deterministic theory/practice progress stages cycled across the background
# roster by student index, so the panel's progress filter buckets
# (practice_completed / practice_pending) each return a representative result
# instead of every enrollment sharing one fixed pair.
#
# The theory column tops out at 26, not 30: QA-WEB-086 split cat. B's 30h
# theory total into 26h of lectures (this counter) plus a separate 4h first
# aid counter (`_create_student_enrollment` sets both to 4/4 when "completed"),
# so 26 is what "theory completed" means for `theory_required`.
BACKGROUND_PROGRESS_STAGES = (
    (0, 0),  # new enrollment, no theory lessons
    (12, 0),  # theory in progress
    (26, 4),  # theory completed, first practical lessons
    (26, 16),  # regular lessons in progress
    (26, 30),  # practice completed, ready for the exam
)

# Background instructor persona indices (0-based, out of BACKGROUND_INSTRUCTOR_COUNT).
# Keeps the school-panel "low availability" / "fully booked" / "on leave" filters
# non-empty without touching the round-robin student roster assignment.
BACKGROUND_LOW_AVAILABILITY_INSTRUCTOR_INDEX = 5
BACKGROUND_HEAVY_LOAD_INSTRUCTOR_INDEX = 0
BACKGROUND_LEAVE_INSTRUCTOR_INDEX = 3

# Weekly pattern overrides for the two persona indices above, replacing their
# entry in BACKGROUND_INSTRUCTOR_WEEKLY_PATTERNS. The low-availability pattern
# leaves a single short weekly slot; the heavily-loaded pattern is sized so its
# few slots are almost always fully booked (near-full schedule) instead of the
# generous multi-block patterns the other six instructors keep.
BACKGROUND_LOW_AVAILABILITY_WEEKLY_PATTERN = {2: [("08:00", "10:00")]}
BACKGROUND_HEAVY_LOAD_WEEKLY_PATTERN = {
    0: [("08:00", "09:30")],
    2: [("08:00", "09:30")],
    4: [("08:00", "09:30")],
}

# License category variety across the 8 background instructors, reusing the
# category codes already seeded for curated staff/services (A, A1, A2, AM, B,
# B+E, C, C+E, D) instead of every instructor sharing a single ["B"] value.
BACKGROUND_INSTRUCTOR_CATEGORIES = [
    ["B", "B+E"],
    ["B"],
    ["A", "B"],
    ["B"],
    ["C", "C+E"],
    ["B"],
    ["A1", "A2"],
    ["B", "D"],
]

# Leave/absence: a full working week marked unavailable for the "on leave"
# instructor persona, anchored to the start of the rolling background window.
BACKGROUND_LEAVE_WEEK_OFFSET = 4
BACKGROUND_LEAVE_DAYS = 5

BACKGROUND_DOMAIN = DEMO_EMAIL_DOMAIN

# Weekly availability per background instructor (index -> weekday -> ranges).
# Weekday: 0=Mon .. 6=Sun. All ranges start/end on :00 or :30 within 08:00-18:00
# so packed 90-minute lessons always satisfy the standard-time invariant.
BACKGROUND_INSTRUCTOR_WEEKLY_PATTERNS = [
    {0: [("08:00", "12:00"), ("13:00", "17:00")], 2: [("08:00", "12:00")], 4: [("13:00", "17:00")]},
    {1: [("09:00", "13:00"), ("14:00", "18:00")], 3: [("09:00", "13:00")], 5: [("08:00", "12:00")]},
    {0: [("14:00", "18:00")], 2: [("08:00", "12:00"), ("13:00", "17:00")], 4: [("08:00", "12:00")]},
    {1: [("08:00", "12:00")], 3: [("08:00", "12:00"), ("13:00", "17:00")], 5: [("09:00", "13:00")]},
    {0: [("08:00", "12:00")], 2: [("14:00", "18:00")], 4: [("08:00", "12:00"), ("13:00", "17:00")]},
    {1: [("13:00", "17:00")], 3: [("08:00", "12:00")], 5: [("08:00", "12:00"), ("13:00", "16:00")]},
    {0: [("09:00", "13:00"), ("14:00", "18:00")], 2: [("09:00", "13:00")], 4: [("14:00", "18:00")]},
    {1: [("08:00", "12:00"), ("13:00", "17:00")], 3: [("14:00", "18:00")], 5: [("08:00", "12:00")]},
]

# Extra active category-B fleet dedicated to the background layer. Registration
# numbers continue after the curated WAB 0001-0005 set.
BACKGROUND_FLEET = [
    {
        "registration_number": "WAB 0006",
        "brand": "Toyota",
        "model": "Yaris",
        "year": 2022,
        "transmission": VehicleTransmission.MANUAL,
    },
    {
        "registration_number": "WAB 0007",
        "brand": "Skoda",
        "model": "Fabia",
        "year": 2021,
        "transmission": VehicleTransmission.MANUAL,
    },
    {
        "registration_number": "WAB 0008",
        "brand": "Toyota",
        "model": "Corolla",
        "year": 2023,
        "transmission": VehicleTransmission.AUTOMATIC,
    },
    {
        "registration_number": "WAB 0009",
        "brand": "Volkswagen",
        "model": "Polo",
        "year": 2022,
        "transmission": VehicleTransmission.MANUAL,
    },
]

# QA-41: every pair of these two lists has to be reachable, because the panel
# tells one learner from another by name. Both lists carry surnames that read
# the same for a woman and a man, so the seed never produces "Anna Kowalski".
_FIRST_NAMES = [
    "Piotr",
    "Anna",
    "Marek",
    "Katarzyna",
    "Tomasz",
    "Magda",
    "Rafał",
    "Ola",
    "Grzegorz",
    "Weronika",
    "Bartek",
    "Natalia",
    "Damian",
    "Iwona",
    "Sebastian",
    "Klaudia",
    "Michał",
    "Agnieszka",
    "Paweł",
    "Joanna",
    "Krzysztof",
    "Ewa",
    "Adam",
    "Monika",
    "Jakub",
    "Alicja",
    "Filip",
    "Karolina",
    "Wojciech",
    "Patrycja",
    "Mateusz",
    "Justyna",
]
_LAST_NAMES = [
    "Nowak",
    "Wójcik",
    "Mazur",
    "Zając",
    "Sikora",
    "Duda",
    "Baran",
    "Kaczmarek",
    "Krawczyk",
    "Kowal",
    "Wróbel",
    "Adamczyk",
    "Kruk",
    "Sowa",
    "Lis",
    "Szewczyk",
    "Sobczak",
    "Wieczorek",
    "Kubiak",
    "Kołodziej",
    "Bąk",
    "Dudek",
    "Gajda",
    "Jarosz",
    "Kot",
    "Marciniak",
    "Pawlak",
    "Stępień",
    "Szymczak",
    "Urban",
    "Walczak",
    "Wilk",
]

# How many different people the pools can name. Instructors and students share
# one index space (students are offset past the instructors), so this is the
# ceiling on both together.
BACKGROUND_NAME_CAPACITY = len(_FIRST_NAMES) * len(_LAST_NAMES)


BACKGROUND_INSTRUCTOR_EMAIL_PREFIX = "bg-instr-"


def background_instructor_email(index: int) -> str:
    return f"{BACKGROUND_INSTRUCTOR_EMAIL_PREFIX}{index + 1:02d}@{BACKGROUND_DOMAIN}"


# Stable business signature for the volume "background" student layer. Nothing
# a demo presenter logs in as to demonstrate a flow uses this prefix, so code
# that must avoid the loginable curated personas can filter on it.
BACKGROUND_STUDENT_EMAIL_PREFIX = "bg-student-"


def background_student_email(index: int) -> str:
    return f"{BACKGROUND_STUDENT_EMAIL_PREFIX}{index + 1:02d}@{BACKGROUND_DOMAIN}"


def background_person_name(index: int) -> tuple[str, str]:
    """A name that no other index in the roster also gets (QA-41).

    Both halves used to be read modulo the same list length, and `index * 5 + 2`
    is still a function of `index % 16`, so the two lists advanced in lockstep
    and produced sixteen distinct people no matter how many the seed asked for.
    A roster of ninety therefore held five or six "Natalia Kowal", which no
    panel can tell apart: five identical rows in the exam dialog were what
    QA-11 was originally reported against.

    Dividing instead of multiplying walks the surname once per full pass of the
    first names, so every pair is reached before any repeats. Past the last
    pair this raises rather than wrapping: a silently duplicated demo learner is
    the defect this function exists to prevent.
    """
    if index >= BACKGROUND_NAME_CAPACITY:
        raise ValueError(
            f"background_person_name({index}) is past the {BACKGROUND_NAME_CAPACITY} "
            "distinct names the demo pools hold (instructors and students share the "
            "index space). Add first names or surnames before seeding a roster this "
            "large, or two demo people would carry the same name."
        )
    first = _FIRST_NAMES[index % len(_FIRST_NAMES)]
    last = _LAST_NAMES[(index // len(_FIRST_NAMES)) % len(_LAST_NAMES)]
    return first, last


def background_birth_date(index: int) -> date:
    year = 1980 + (index % 25)
    month = (index * 7) % 12 + 1
    day = (index * 3) % 27 + 1
    return date(year, month, day)


def background_phone(index: int) -> str:
    return f"+48 700 {index + 1:03d} {index + 1:03d}"


def background_progress(index: int) -> tuple[int, int]:
    return BACKGROUND_PROGRESS_STAGES[index % len(BACKGROUND_PROGRESS_STAGES)]
