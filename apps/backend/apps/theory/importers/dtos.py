from __future__ import annotations

from dataclasses import dataclass, field


@dataclass(frozen=True)
class SpreadsheetQuestionRow:
    sheet_name: str
    row_number: int
    values: dict[str, str]


@dataclass(frozen=True)
class TranslatedContent:
    text: str
    options: dict[str, str]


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
    translations: dict[str, TranslatedContent] = field(default_factory=dict)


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
    translation_counts: dict[str, int] = field(default_factory=dict)
    release_version: str = ""
