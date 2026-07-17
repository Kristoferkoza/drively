from __future__ import annotations

from apps.theory.constants import LICENSE_CATEGORY_CONFIG
from apps.theory.models import AnswerKey

SPREADSHEET_NS = {"m": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
RELATIONSHIP_NS = {"r": "http://schemas.openxmlformats.org/package/2006/relationships"}
OFFICE_REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"

DEFAULT_SHEET_NAME = "katalog"
VERIFICATION_SHEET_NAME = "W trakcie weryfikacji"

QUESTION_NUMBER_HEADER = "Numer pytania"
QUESTION_TEXT_HEADER = "Pytanie"
ANSWER_A_HEADER = "Odpowiedź A"
ANSWER_B_HEADER = "Odpowiedź B"
ANSWER_C_HEADER = "Odpowiedź C"
CORRECT_ANSWER_HEADER = "Poprawna odp"
MEDIA_HEADER = "Media"
SCOPE_HEADER = "Zakres struktury"
POINTS_HEADER = "Liczba punktów"
LICENSE_CATEGORIES_HEADER = "Kategorie"

VALID_LICENSE_CATEGORY_CODES = {category["code"] for category in LICENSE_CATEGORY_CONFIG}

REQUIRED_HEADERS = (
    QUESTION_NUMBER_HEADER,
    QUESTION_TEXT_HEADER,
    CORRECT_ANSWER_HEADER,
    SCOPE_HEADER,
    POINTS_HEADER,
    LICENSE_CATEGORIES_HEADER,
)

YES_NO_OPTIONS = (
    {"key": AnswerKey.YES, "label": "Tak", "order": 0},
    {"key": AnswerKey.NO, "label": "Nie", "order": 1},
)

# Suffix in the XLSX header -> language code (a TranslationLanguage value).
TRANSLATION_HEADER_SUFFIXES = (
    ("EN", "en"),
    ("D", "de"),
    ("UA", "uk"),
)


def _translation_headers(suffix: str) -> dict[str, str]:
    return {
        "question": f"{QUESTION_TEXT_HEADER} [{suffix}]",
        AnswerKey.A: f"{ANSWER_A_HEADER} [{suffix}]",
        AnswerKey.B: f"{ANSWER_B_HEADER} [{suffix}]",
        AnswerKey.C: f"{ANSWER_C_HEADER} [{suffix}]",
    }


TRANSLATION_COLUMN_HEADERS = {
    language: _translation_headers(suffix) for suffix, language in TRANSLATION_HEADER_SUFFIXES
}

YES_NO_OPTIONS_BY_LANGUAGE = {
    "en": {AnswerKey.YES: "Yes", AnswerKey.NO: "No"},
    "de": {AnswerKey.YES: "Ja", AnswerKey.NO: "Nein"},
    "uk": {AnswerKey.YES: "Так", AnswerKey.NO: "Ні"},
}

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
VIDEO_EXTENSIONS = {".mp4", ".webm", ".mov", ".wmv"}
MEDIA_MIME_TYPES = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".mov": "video/quicktime",
    ".wmv": "video/x-ms-wmv",
}

FIRST_AID_KEYWORDS = (
    "112",
    "alkohol",
    "aptecz",
    "narkot",
    "nietrzez",
    "pierwsza pomoc",
    "poszkod",
    "przytomn",
    "ratunk",
    "reanim",
    "rann",
    "wypad",
)

VEHICLE_MAINTENANCE_KEYWORDS = (
    "akumulator",
    "hamulc",
    "kontrolk",
    "olej",
    "opon",
    "ogumien",
    "plyn",
    "silnik",
    "stan techniczny",
    "swiatel",
    "swiatla",
    "tablic",
    "wycieraczk",
)

DRIVING_TECHNIQUE_KEYWORDS = (
    "aquaplan",
    "autostrad",
    "bieg",
    "cofan",
    "hamow",
    "luk",
    "manewr",
    "park",
    "poslizg",
    "predkosc",
    "przyczep",
    "rusz",
    "skret",
    "sprzeg",
    "zawrac",
)

ROAD_SIGNS_AND_SIGNALS_KEYWORDS = (
    "linia",
    "pas do jazdy",
    "poziom",
    "sygnal",
    "sygnaliz",
    "swiatlo",
    "tablicz",
    "znak",
)

RIGHT_OF_WAY_KEYWORDS = (
    "kolizyj",
    "pies",
    "pierwszen",
    "przejazd kolej",
    "przejsc",
    "rower",
    "rondo",
    "skrzyz",
    "tramwaj",
    "uprzywilej",
    "ustap",
)

SPEED_AND_DISTANCE_KEYWORDS = (
    "droga hamowania",
    "km/h",
    "odleglosc",
    "odstep",
    "ograniczenie predkosci",
    "predkosc",
    "szybkosc",
)

TRAFFIC_MANOEUVRES_KEYWORDS = (
    "pas ruchu",
    "omij",
    "postoj",
    "wymin",
    "wyprzed",
    "wlaczanie sie",
    "zmiana pasa",
    "zatrzym",
    "zawrac",
)

DRIVER_OBLIGATIONS_KEYWORDS = (
    "dowod",
    "dokument",
    "kontrola drogowa",
    "mandat",
    "obowiazek",
    "odpowiedzial",
    "policj",
    "prawo jazdy",
    "uprawnien",
    "ubezpiec",
)
