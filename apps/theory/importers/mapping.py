from __future__ import annotations

from collections.abc import Iterable

from apps.theory.importers.constants import (
    ANSWER_A_HEADER,
    ANSWER_B_HEADER,
    ANSWER_C_HEADER,
    CORRECT_ANSWER_HEADER,
    DRIVER_OBLIGATIONS_KEYWORDS,
    DRIVING_TECHNIQUE_KEYWORDS,
    FIRST_AID_KEYWORDS,
    LICENSE_CATEGORIES_HEADER,
    MEDIA_HEADER,
    POINTS_HEADER,
    QUESTION_NUMBER_HEADER,
    QUESTION_TEXT_HEADER,
    RIGHT_OF_WAY_KEYWORDS,
    ROAD_SIGNS_AND_SIGNALS_KEYWORDS,
    SCOPE_HEADER,
    SPEED_AND_DISTANCE_KEYWORDS,
    TRAFFIC_MANOEUVRES_KEYWORDS,
    VEHICLE_MAINTENANCE_KEYWORDS,
    YES_NO_OPTIONS,
)
from apps.theory.importers.dto import ImportedTheoryQuestion, SpreadsheetQuestionRow
from apps.theory.importers.media import (
    build_media_alt,
    build_media_url,
    get_media_mime_type,
    get_media_type,
)
from apps.theory.importers.validation import (
    normalize_key,
    normalize_text,
    split_license_categories,
    validate_license_categories,
)
from apps.theory.models import AnswerKey, QuestionCategory, QuestionScope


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
        media_alt=build_media_alt(media_name, external_id),
    )
