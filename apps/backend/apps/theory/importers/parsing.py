from __future__ import annotations

import unicodedata
from collections.abc import Iterable
from pathlib import Path

from apps.theory.importers.constants import (
    ANSWER_A_HEADER,
    ANSWER_B_HEADER,
    ANSWER_C_HEADER,
    CORRECT_ANSWER_HEADER,
    DEFAULT_SHEET_NAME,
    IMAGE_EXTENSIONS,
    LICENSE_CATEGORIES_HEADER,
    MEDIA_HEADER,
    MEDIA_MIME_TYPES,
    POINTS_HEADER,
    QUESTION_NUMBER_HEADER,
    QUESTION_TEXT_HEADER,
    SCOPE_HEADER,
    TRANSLATION_COLUMN_HEADERS,
    VALID_LICENSE_CATEGORY_CODES,
    VIDEO_EXTENSIONS,
    YES_NO_OPTIONS,
    YES_NO_OPTIONS_BY_LANGUAGE,
)
from apps.theory.importers.dtos import (
    ImportedTheoryQuestion,
    ImportIssue,
    ParseResult,
    SpreadsheetQuestionRow,
    TranslatedContent,
)
from apps.theory.media_urls import build_question_media_url
from apps.theory.models import AnswerKey, MediaType, QuestionScope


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
        category
        for category in normalized_categories
        if category not in VALID_LICENSE_CATEGORY_CODES
    ]
    if unsupported_categories:
        joined_categories = ", ".join(unsupported_categories)
        msg = f"Unsupported driving license categories: {joined_categories}."
        raise ValueError(msg)
    if not normalized_categories:
        msg = "Question has no driving license categories."
        raise ValueError(msg)
    return normalized_categories


def get_media_type(media_name: str) -> str:
    extension = Path(media_name).suffix.lower()
    if extension in IMAGE_EXTENSIONS:
        return MediaType.IMAGE
    if extension in VIDEO_EXTENSIONS:
        return MediaType.VIDEO
    return ""


def get_media_mime_type(media_name: str) -> str:
    if not media_name:
        return ""
    return MEDIA_MIME_TYPES.get(Path(media_name).suffix.lower(), "")


def build_media_url(media_name: str, media_base_url: str) -> str:
    # An empty base is not a reason to drop the file. It used to be, and that is
    # how 1711 imported questions ended up declaring an image they had no
    # address for: media_type and media_title were written, media_url was not.
    return build_question_media_url(media_name, media_base_url)


def build_media_alt(media_name: str) -> str:
    # The catalog describes no picture, and a screen reader has no use for the question number.
    return "Materiał do pytania" if media_name else ""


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


def build_options(values: dict[str, str], correct_answer: str) -> list[dict[str, str | int]]:
    if correct_answer in {AnswerKey.YES, AnswerKey.NO}:
        return list(YES_NO_OPTIONS)

    option_headers = (
        (AnswerKey.A, ANSWER_A_HEADER),
        (AnswerKey.B, ANSWER_B_HEADER),
        (AnswerKey.C, ANSWER_C_HEADER),
    )
    options: list[dict[str, str | int]] = [
        {"key": key, "label": normalize_text(values.get(header)), "order": order}
        for order, (key, header) in enumerate(option_headers)
        if normalize_text(values.get(header))
    ]
    if correct_answer not in {str(option["key"]) for option in options}:
        msg = f"Correct answer {correct_answer} has no matching option label."
        raise ValueError(msg)
    return options


def build_translations(
    values: dict[str, str],
    correct_answer: str,
    options: list[dict[str, str | int]],
) -> dict[str, TranslatedContent]:
    translations: dict[str, TranslatedContent] = {}
    is_yes_no = correct_answer in {AnswerKey.YES, AnswerKey.NO}
    option_keys = [str(option["key"]) for option in options]

    for language, headers in TRANSLATION_COLUMN_HEADERS.items():
        text = normalize_text(values.get(headers["question"]))
        if not text:
            continue

        translated_options: dict[str, str]
        if is_yes_no:
            translated_options = dict(YES_NO_OPTIONS_BY_LANGUAGE[language])
        else:
            translated_options = {}
            for key in option_keys:
                label = normalize_text(values.get(headers[key]))
                if label:
                    translated_options[key] = label

        translations[language] = TranslatedContent(text=text, options=translated_options)
    return translations


def parse_question_row(
    row: SpreadsheetQuestionRow,
    *,
    media_base_url: str = "",
) -> ImportedTheoryQuestion:
    from apps.theory.importers.categorization import infer_question_category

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
    translations = build_translations(values, correct_answer, options)

    return ImportedTheoryQuestion(
        external_id=external_id,
        scope=scope,
        points=points,
        category=infer_question_category(text, option_labels),
        license_categories=license_categories,
        text=text,
        correct_answer=correct_answer,
        options=options,
        media_type=get_media_type(media_name),
        media_url=build_media_url(media_name, media_base_url),
        media_mime_type=get_media_mime_type(media_name),
        media_title=media_name,
        media_alt=build_media_alt(media_name),
        translations=translations,
    )


def parse_theory_question_spreadsheet(
    path: str | Path,
    *,
    sheet_names: Iterable[str] = (DEFAULT_SHEET_NAME,),
    license_category: str | None = None,
    media_base_url: str = "",
) -> ParseResult:
    from apps.theory.importers.spreadsheet import iter_spreadsheet_question_rows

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
