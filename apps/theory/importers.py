from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass
from pathlib import Path
from typing import Iterable
from urllib.parse import quote
from zipfile import ZipFile
import xml.etree.ElementTree as ET

from django.db import transaction

from apps.theory.constants import LICENSE_CATEGORY_CONFIG
from apps.theory.models import (
    AnswerKey,
    LicenseCategory,
    MediaType,
    Question,
    QuestionCategory,
    QuestionOption,
    QuestionScope,
)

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


@dataclass(frozen=True)
class SpreadsheetQuestionRow:
    sheet_name: str
    row_number: int
    values: dict[str, str]


@dataclass(frozen=True)
class ImportedTheoryQuestion:
    external_id: str
    scope: str
    points: int
    category: str
    license_categories: list[str]
    text: str
    correct_answer: str
    options: list[dict[str, str | int]]
    media_type: str
    media_url: str
    media_mime_type: str
    media_title: str
    media_alt: str


@dataclass(frozen=True)
class ImportIssue:
    sheet_name: str
    row_number: int
    message: str


@dataclass(frozen=True)
class ParseResult:
    questions: list[ImportedTheoryQuestion]
    skipped_rows: int
    issues: list[ImportIssue]


@dataclass(frozen=True)
class QuestionImportResult:
    created: int
    updated: int
    deactivated: int
    skipped_rows: int
    issues: list[ImportIssue]


def normalize_text(value: object) -> str:
    return str(value or "").replace("\u00a0", " ").strip()


def normalize_key(value: object) -> str:
    text = normalize_text(value).casefold()
    text = unicodedata.normalize("NFKD", text)
    return "".join(char for char in text if not unicodedata.combining(char))


def split_license_categories(value: str) -> list[str]:
    seen_categories = []
    for category in normalize_text(value).split(","):
        code = category.strip().upper()
        if not code or code in seen_categories:
            continue
        seen_categories.append(code)
    return seen_categories


def validate_license_categories(categories: Iterable[str]) -> list[str]:
    normalized_categories = [category.upper() for category in categories]
    unsupported_categories = [
        category for category in normalized_categories if category not in VALID_LICENSE_CATEGORY_CODES
    ]
    if unsupported_categories:
        joined_categories = ", ".join(unsupported_categories)
        msg = f"Unsupported driving license categories: {joined_categories}."
        raise ValueError(msg)
    if not normalized_categories:
        msg = "Question has no driving license categories."
        raise ValueError(msg)
    return normalized_categories


def normalize_sheet_target(target: str) -> str:
    target = target.lstrip("/")
    if target.startswith("xl/"):
        return target
    return f"xl/{target}"


def get_shared_strings(workbook: ZipFile) -> list[str]:
    if "xl/sharedStrings.xml" not in workbook.namelist():
        return []

    root = ET.fromstring(workbook.read("xl/sharedStrings.xml"))
    strings = []
    for item in root.findall("m:si", SPREADSHEET_NS):
        strings.append("".join(node.text or "" for node in item.findall(".//m:t", SPREADSHEET_NS)))
    return strings


def get_sheet_paths_by_name(workbook: ZipFile) -> dict[str, str]:
    workbook_root = ET.fromstring(workbook.read("xl/workbook.xml"))
    rels_root = ET.fromstring(workbook.read("xl/_rels/workbook.xml.rels"))
    targets_by_id = {rel.attrib["Id"]: rel.attrib["Target"] for rel in rels_root}

    sheet_paths = {}
    for sheet in workbook_root.findall("m:sheets/m:sheet", SPREADSHEET_NS):
        relation_id = sheet.attrib[f"{{{OFFICE_REL_NS}}}id"]
        sheet_paths[sheet.attrib["name"]] = normalize_sheet_target(targets_by_id[relation_id])
    return sheet_paths


def get_column_from_reference(reference: str) -> str:
    match = re.match(r"([A-Z]+)", reference)
    if not match:
        msg = f"Unsupported cell reference: {reference}"
        raise ValueError(msg)
    return match.group(1)


def get_row_from_reference(reference: str) -> int:
    match = re.search(r"(\d+)$", reference)
    if not match:
        msg = f"Unsupported cell reference: {reference}"
        raise ValueError(msg)
    return int(match.group(1))


def read_cell_value(cell: ET.Element, shared_strings: list[str]) -> str:
    value_node = cell.find("m:v", SPREADSHEET_NS)
    if cell.attrib.get("t") == "inlineStr":
        return normalize_text(
            "".join(node.text or "" for node in cell.findall(".//m:t", SPREADSHEET_NS))
        )
    if value_node is None:
        return ""

    raw_value = value_node.text or ""
    if cell.attrib.get("t") == "s" and raw_value:
        return normalize_text(shared_strings[int(raw_value)])
    return normalize_text(raw_value)


def iter_sheet_rows(
    workbook: ZipFile,
    *,
    sheet_name: str,
    sheet_path: str,
    shared_strings: list[str],
) -> Iterable[SpreadsheetQuestionRow]:
    root = ET.fromstring(workbook.read(sheet_path))
    raw_rows = root.findall("m:sheetData/m:row", SPREADSHEET_NS)
    if not raw_rows:
        return

    header_cells = {
        get_column_from_reference(cell.attrib["r"]): read_cell_value(cell, shared_strings)
        for cell in raw_rows[0].findall("m:c", SPREADSHEET_NS)
    }
    missing_headers = [header for header in REQUIRED_HEADERS if header not in header_cells.values()]
    if missing_headers:
        joined_headers = ", ".join(missing_headers)
        msg = f"Sheet {sheet_name} is missing required headers: {joined_headers}."
        raise ValueError(msg)

    for row in raw_rows[1:]:
        values = {}
        for cell in row.findall("m:c", SPREADSHEET_NS):
            column = get_column_from_reference(cell.attrib["r"])
            header = header_cells.get(column)
            if header:
                values[header] = read_cell_value(cell, shared_strings)
        yield SpreadsheetQuestionRow(
            sheet_name=sheet_name,
            row_number=int(row.attrib.get("r") or get_row_from_reference(row[0].attrib["r"])),
            values=values,
        )


def iter_spreadsheet_question_rows(
    path: str | Path, *, sheet_names: Iterable[str]
) -> Iterable[SpreadsheetQuestionRow]:
    with ZipFile(path) as workbook:
        shared_strings = get_shared_strings(workbook)
        sheet_paths = get_sheet_paths_by_name(workbook)
        for sheet_name in sheet_names:
            if sheet_name not in sheet_paths:
                available_sheets = ", ".join(sheet_paths)
                msg = f"Sheet {sheet_name} not found. Available sheets: {available_sheets}."
                raise ValueError(msg)
            yield from iter_sheet_rows(
                workbook,
                sheet_name=sheet_name,
                sheet_path=sheet_paths[sheet_name],
                shared_strings=shared_strings,
            )


def map_scope(value: str) -> str:
    normalized = normalize_key(value)
    if normalized.startswith("podstaw"):
        return QuestionScope.BASIC
    if normalized.startswith("specjal"):
        return QuestionScope.SPECIALIST
    msg = f"Unsupported question scope: {value or '<empty>'}."
    raise ValueError(msg)


def map_answer_key(value: str) -> str:
    normalized = normalize_text(value).upper()
    if normalized == "T":
        return AnswerKey.YES
    if normalized == "N":
        return AnswerKey.NO
    if normalized in {AnswerKey.A, AnswerKey.B, AnswerKey.C}:
        return normalized
    msg = f"Unsupported correct answer: {value or '<empty>'}."
    raise ValueError(msg)


def infer_question_category(text: str, option_labels: Iterable[str]) -> str:
    haystack = normalize_key(" ".join([text, *option_labels]))
    if any(keyword in haystack for keyword in FIRST_AID_KEYWORDS):
        return QuestionCategory.ACCIDENT_AND_FIRST_AID
    if any(keyword in haystack for keyword in VEHICLE_MAINTENANCE_KEYWORDS):
        return QuestionCategory.VEHICLE_MAINTENANCE
    if any(keyword in haystack for keyword in ROAD_SIGNS_AND_SIGNALS_KEYWORDS):
        return QuestionCategory.ROAD_SIGNS_AND_SIGNALS
    if any(keyword in haystack for keyword in RIGHT_OF_WAY_KEYWORDS):
        return QuestionCategory.RIGHT_OF_WAY
    if any(keyword in haystack for keyword in SPEED_AND_DISTANCE_KEYWORDS):
        return QuestionCategory.SPEED_AND_DISTANCE
    if any(keyword in haystack for keyword in TRAFFIC_MANOEUVRES_KEYWORDS):
        return QuestionCategory.TRAFFIC_MANOEUVRES
    if any(keyword in haystack for keyword in DRIVER_OBLIGATIONS_KEYWORDS):
        return QuestionCategory.DRIVER_OBLIGATIONS
    if any(keyword in haystack for keyword in DRIVING_TECHNIQUE_KEYWORDS):
        return QuestionCategory.DRIVING_TECHNIQUE
    return QuestionCategory.ROAD_RULES


def build_options(values: dict[str, str], correct_answer: str) -> list[dict[str, str | int]]:
    if correct_answer in {AnswerKey.YES, AnswerKey.NO}:
        return list(YES_NO_OPTIONS)

    option_headers = (
        (AnswerKey.A, ANSWER_A_HEADER),
        (AnswerKey.B, ANSWER_B_HEADER),
        (AnswerKey.C, ANSWER_C_HEADER),
    )
    options = [
        {"key": key, "label": normalize_text(values.get(header)), "order": order}
        for order, (key, header) in enumerate(option_headers)
        if normalize_text(values.get(header))
    ]
    if correct_answer not in {str(option["key"]) for option in options}:
        msg = f"Correct answer {correct_answer} has no matching option label."
        raise ValueError(msg)
    return options


def get_media_type(media_name: str) -> str:
    extension = Path(media_name).suffix.lower()
    if extension in IMAGE_EXTENSIONS:
        return MediaType.IMAGE
    if extension in VIDEO_EXTENSIONS:
        return MediaType.VIDEO
    return ""


def build_media_url(media_name: str, media_base_url: str) -> str:
    if not media_name or not media_base_url:
        return ""
    return f"{media_base_url.rstrip('/')}/{quote(media_name, safe='')}"


def parse_question_row(
    row: SpreadsheetQuestionRow,
    *,
    media_base_url: str = "",
) -> ImportedTheoryQuestion:
    values = row.values
    external_id = normalize_text(values.get(QUESTION_NUMBER_HEADER))
    text = normalize_text(values.get(QUESTION_TEXT_HEADER))
    if not external_id or not text:
        msg = "Question number or text is empty."
        raise ValueError(msg)

    license_categories = validate_license_categories(
        split_license_categories(values.get(LICENSE_CATEGORIES_HEADER, ""))
    )
    scope = map_scope(values.get(SCOPE_HEADER, ""))
    correct_answer = map_answer_key(values.get(CORRECT_ANSWER_HEADER, ""))
    options = build_options(values, correct_answer)
    option_labels = [str(option["label"]) for option in options]
    points = int(normalize_text(values.get(POINTS_HEADER)))
    media_name = normalize_text(values.get(MEDIA_HEADER))
    media_type = get_media_type(media_name)

    return ImportedTheoryQuestion(
        external_id=external_id,
        scope=scope,
        points=points,
        category=infer_question_category(text, option_labels),
        license_categories=license_categories,
        text=text,
        correct_answer=correct_answer,
        options=options,
        media_type=media_type,
        media_url=build_media_url(media_name, media_base_url),
        media_mime_type=(
            MEDIA_MIME_TYPES.get(Path(media_name).suffix.lower(), "")
            if media_name
            else ""
        ),
        media_title=media_name,
        media_alt=f"Materiał do pytania {external_id}" if media_name else "",
    )


def parse_theory_question_spreadsheet(
    path: str | Path,
    *,
    sheet_names: Iterable[str] = (DEFAULT_SHEET_NAME,),
    license_category: str | None = None,
    media_base_url: str = "",
) -> ParseResult:
    questions = []
    issues = []
    skipped_rows = 0
    normalized_license_category = license_category.upper() if license_category else None
    if normalized_license_category and normalized_license_category not in VALID_LICENSE_CATEGORY_CODES:
        msg = f"Unsupported driving license category: {normalized_license_category}."
        raise ValueError(msg)

    for row in iter_spreadsheet_question_rows(path, sheet_names=sheet_names):
        values = row.values
        if not any(values.values()):
            skipped_rows += 1
            continue

        license_categories = split_license_categories(values.get(LICENSE_CATEGORIES_HEADER, ""))
        if normalized_license_category and normalized_license_category not in license_categories:
            skipped_rows += 1
            continue

        try:
            questions.append(parse_question_row(row, media_base_url=media_base_url))
        except (TypeError, ValueError) as exc:
            skipped_rows += 1
            issues.append(ImportIssue(row.sheet_name, row.row_number, str(exc)))

    return ParseResult(questions=questions, skipped_rows=skipped_rows, issues=issues)


def ensure_license_categories() -> None:
    for category in LICENSE_CATEGORY_CONFIG:
        LicenseCategory.objects.update_or_create(
            code=category["code"],
            defaults={
                "name": category["name"],
                "order": category["order"],
                "is_active": True,
            },
        )


def import_theory_questions(
    questions: Iterable[ImportedTheoryQuestion],
    *,
    deactivate_missing: bool = False,
    dry_run: bool = False,
) -> QuestionImportResult:
    if dry_run:
        return QuestionImportResult(
            created=0,
            updated=0,
            deactivated=0,
            skipped_rows=0,
            issues=[],
        )

    created = 0
    updated = 0
    imported_external_ids = []
    question_list = list(questions)

    with transaction.atomic():
        ensure_license_categories()

        for imported_question in question_list:
            imported_external_ids.append(imported_question.external_id)

            question, was_created = Question.objects.update_or_create(
                external_id=imported_question.external_id,
                defaults={
                    "scope": imported_question.scope,
                    "points": imported_question.points,
                    "category": imported_question.category,
                    "topic": "",
                    "text": imported_question.text,
                    "correct_answer": imported_question.correct_answer,
                    "explanation": "",
                    "is_active": True,
                    "media_type": imported_question.media_type,
                    "media_url": imported_question.media_url,
                    "media_mime_type": imported_question.media_mime_type,
                    "media_title": imported_question.media_title,
                    "media_alt": imported_question.media_alt,
                },
            )
            question.license_categories.set(imported_question.license_categories)
            question.options.all().delete()
            QuestionOption.objects.bulk_create(
                QuestionOption(question=question, **option_data)
                for option_data in imported_question.options
            )
            if was_created:
                created += 1
            else:
                updated += 1

        deactivated = 0
        if deactivate_missing:
            deactivated = Question.objects.exclude(
                external_id__in=imported_external_ids
            ).update(is_active=False)

    return QuestionImportResult(
        created=created,
        updated=updated,
        deactivated=deactivated,
        skipped_rows=0,
        issues=[],
    )
