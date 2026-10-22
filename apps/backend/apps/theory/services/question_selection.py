import random
from typing import Any

from django.db.models import Prefetch

from apps.theory.constants import (
    BASIC_ANSWER_SECONDS,
    BASIC_READ_SECONDS,
    DEFAULT_LICENSE_CATEGORY_CODE,
    EXAM_SESSION_BLUEPRINT,
    SPECIALIST_TOTAL_SECONDS,
)
from apps.theory.models import (
    LicenseCategory,
    Question,
    QuestionOption,
    QuestionScope,
    TranslationLanguage,
)
from apps.theory.services.common import NotEnoughQuestionsError, QuestionTiming


def normalize_license_category_code(license_category_code: str | None = None) -> str:
    return (license_category_code or DEFAULT_LICENSE_CATEGORY_CODE).upper()


def get_active_questions_for_license_category(license_category_code: str | None = None):
    # Distinct because a question tied to several categories would come back once per match.
    return Question.objects.filter(
        is_active=True,
        license_categories__code=normalize_license_category_code(license_category_code),
    ).distinct()


def get_license_categories() -> list[dict[str, Any]]:
    return [
        {
            "code": category.code,
            "name": category.name,
            "order": category.order,
        }
        for category in LicenseCategory.objects.filter(is_active=True).order_by("order", "code")
    ]


# The phone mirrors this offline; tests/theory/exam_parity_vectors.json pins both.
def get_question_timing(scope: str, *, accelerated: bool = False) -> QuestionTiming:
    if scope == QuestionScope.BASIC and accelerated:
        return QuestionTiming(
            read_seconds=0, answer_seconds=BASIC_READ_SECONDS + BASIC_ANSWER_SECONDS
        )
    if scope == QuestionScope.BASIC:
        return QuestionTiming(read_seconds=BASIC_READ_SECONDS, answer_seconds=BASIC_ANSWER_SECONDS)
    return QuestionTiming(read_seconds=0, answer_seconds=SPECIALIST_TOTAL_SECONDS)


def get_active_questions_for_blueprint(
    license_category_code: str | None = None, *, language: str | None = None
) -> list[Question]:
    selected: list[Question] = []
    option_prefetch = Prefetch(
        "options",
        queryset=QuestionOption.objects.order_by("order", "key").prefetch_related("translations"),
    )
    base_prefetch = [option_prefetch, "translations"]

    for entry in EXAM_SESSION_BLUEPRINT:
        qs = list(
            get_active_questions_for_license_category(license_category_code)
            .filter(
                scope=entry["scope"],
                points=entry["points"],
            )
            .prefetch_related(*base_prefetch)
        )
        if len(qs) < entry["count"]:
            raise NotEnoughQuestionsError(
                f"Not enough {entry['scope']} questions worth {entry['points']} points. "
                f"Required {entry['count']}, found {len(qs)}."
            )
        selected.extend(random.sample(qs, entry["count"]))

    basic_questions = [q for q in selected if q.scope == QuestionScope.BASIC]
    specialist_questions = [q for q in selected if q.scope == QuestionScope.SPECIALIST]
    random.shuffle(basic_questions)
    random.shuffle(specialist_questions)
    return [*basic_questions, *specialist_questions]


def build_media_snapshot(question: Question) -> dict[str, Any] | None:
    if not question.media_url:
        return None

    return {
        "type": question.media_type,
        "url": question.media_url,
        "mimeType": question.media_mime_type,
        "title": question.media_title,
        "alt": question.media_alt,
    }


def _is_translatable_language(language: str | None) -> bool:
    return bool(language) and language in TranslationLanguage.values


def localized_question_text(question: Question, language: str | None) -> str:
    if not _is_translatable_language(language):
        return question.text
    for translation in question.translations.all():
        if translation.language == language:
            return translation.text or question.text
    return question.text


def localized_option_label(option: QuestionOption, language: str | None) -> str:
    if not _is_translatable_language(language):
        return option.label
    for translation in option.translations.all():
        if translation.language == language:
            return translation.label or option.label
    return option.label


def build_options_snapshot(
    question: Question, *, language: str | None = None
) -> list[dict[str, str]]:
    return [
        {"key": option.key, "label": localized_option_label(option, language)}
        for option in question.options.all()
    ]


def serialize_question_from_model(
    question: Question, *, last_answered_at=None, language: str | None = None
) -> dict[str, Any]:
    data = {
        "id": question.id,
        "sourceQuestionId": question.external_id,
        "scope": question.scope,
        "points": question.points,
        "category": question.category,
        "topic": question.topic,
        "text": localized_question_text(question, language),
        "options": build_options_snapshot(question, language=language),
        "media": build_media_snapshot(question),
    }
    if last_answered_at is not None:
        data["lastAnsweredAt"] = last_answered_at.isoformat()
    return data
