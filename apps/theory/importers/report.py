from __future__ import annotations

from dataclasses import dataclass

from apps.theory.importers.dto import ImportedTheoryQuestion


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
