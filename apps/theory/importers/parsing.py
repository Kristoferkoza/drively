from __future__ import annotations

from collections.abc import Iterable
from pathlib import Path
import re
from zipfile import ZipFile
import xml.etree.ElementTree as ET

from apps.theory.importers.constants import (
    DEFAULT_SHEET_NAME,
    LICENSE_CATEGORIES_HEADER,
    OFFICE_REL_NS,
    REQUIRED_HEADERS,
    SPREADSHEET_NS,
    VALID_LICENSE_CATEGORY_CODES,
)
from apps.theory.importers.dto import SpreadsheetQuestionRow
from apps.theory.importers.mapping import parse_question_row
from apps.theory.importers.report import ImportIssue, ParseResult
from apps.theory.importers.validation import normalize_text, split_license_categories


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
        strings.append(
            "".join(node.text or "" for node in item.findall(".//m:t", SPREADSHEET_NS))
        )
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
    if (
        normalized_license_category
        and normalized_license_category not in VALID_LICENSE_CATEGORY_CODES
    ):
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
