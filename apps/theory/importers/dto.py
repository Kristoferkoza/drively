from __future__ import annotations

from dataclasses import dataclass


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
