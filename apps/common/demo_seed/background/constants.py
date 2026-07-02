from datetime import date

from apps.schools.models import VehicleTransmission

# Deterministic seeds. The people/week-plan draws use one stream; the per-lesson
# choices (status, topic, documentation) use a separate independent stream.
DEMO_BACKGROUND_RNG_SEED = 20260702
DEMO_BACKGROUND_LESSON_SEED = 20260703

BACKGROUND_INSTRUCTOR_COUNT = 8
BACKGROUND_STUDENT_COUNT = 40

# Rolling window: 12 weeks back and 12 weeks forward around "now".
BACKGROUND_WINDOW_WEEKS = 12
BACKGROUND_TOTAL_WEEKS = BACKGROUND_WINDOW_WEEKS * 2

LESSON_DURATION_MINUTES = 90

# Volume floor asserted by tests. Expected realised volume is ~500-560.
BACKGROUND_LESSON_MINIMUM = 400

# Per-student activity used by the scheduler week-plan (drawn deterministically).
STUDENT_ACTIVE_LEN_RANGE = (10, 20)  # weeks the student is enrolled/active
STUDENT_WEEKLY_PROB_RANGE = (0.80, 1.00)  # chance of a lesson in an active week

BACKGROUND_DOMAIN = "drively.com"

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
]


def background_instructor_email(index: int) -> str:
    return f"bg-instr-{index + 1:02d}@{BACKGROUND_DOMAIN}"


def background_student_email(index: int) -> str:
    return f"bg-student-{index + 1:02d}@{BACKGROUND_DOMAIN}"


def background_person_name(index: int) -> tuple[str, str]:
    first = _FIRST_NAMES[index % len(_FIRST_NAMES)]
    last = _LAST_NAMES[(index * 5 + 2) % len(_LAST_NAMES)]
    return first, last


def background_birth_date(index: int) -> date:
    year = 1980 + (index % 25)
    month = (index * 7) % 12 + 1
    day = (index * 3) % 27 + 1
    return date(year, month, day)


def background_phone(index: int) -> str:
    return f"+48 700 {index + 1:03d} {index + 1:03d}"
