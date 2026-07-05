import pytest
from django.db import IntegrityError

from apps.theory.models import (
    AnswerKey,
    Question,
    QuestionOption,
    QuestionOptionTranslation,
    QuestionScope,
    QuestionTranslation,
    TranslationLanguage,
)
from apps.theory.services.question_selection import serialize_question_from_model

pytestmark = pytest.mark.django_db


def _make_question():
    return Question.objects.create(
        external_id="q-1",
        scope=QuestionScope.BASIC,
        points=1,
        text="Czy wolno jechac?",
        correct_answer=AnswerKey.A,
    )


def test_translation_language_values():
    assert set(TranslationLanguage.values) == {"uk", "de", "en"}


def test_question_translation_is_unique_per_language():
    question = _make_question()
    QuestionTranslation.objects.create(
        question=question, language=TranslationLanguage.UK, text="Чи можна їхати?"
    )
    with pytest.raises(IntegrityError):
        QuestionTranslation.objects.create(
            question=question, language=TranslationLanguage.UK, text="duplikat"
        )


def test_option_translation_round_trip():
    question = _make_question()
    option = QuestionOption.objects.create(
        question=question, key=AnswerKey.A, label="Tak", order=0
    )
    QuestionOptionTranslation.objects.create(
        option=option, language=TranslationLanguage.EN, label="Yes"
    )
    assert option.translations.get(language="en").label == "Yes"
    assert question.translations.count() == 0


def _question_with_translations():
    question = Question.objects.create(
        external_id="q-2",
        scope=QuestionScope.SPECIALIST,
        points=2,
        text="Jaka odleglosc?",
        correct_answer=AnswerKey.B,
    )
    for key, label, order in [("A", "800 m.", 0), ("B", "500 m.", 1), ("C", "200 m.", 2)]:
        option = QuestionOption.objects.create(
            question=question, key=key, label=label, order=order
        )
        if key == "B":
            QuestionOptionTranslation.objects.create(
                option=option, language=TranslationLanguage.EN, label="500 metres."
            )
    QuestionTranslation.objects.create(
        question=question, language=TranslationLanguage.EN, text="What distance?"
    )
    return question


def test_serialize_localizes_text_and_options_with_pl_fallback():
    question = _question_with_translations()

    data = serialize_question_from_model(question, language="en")

    assert data["text"] == "What distance?"
    labels = {option["key"]: option["label"] for option in data["options"]}
    assert labels["B"] == "500 metres."
    # A i C bez tlumaczenia -> fallback PL
    assert labels["A"] == "800 m."
    assert labels["C"] == "200 m."


def test_serialize_pl_or_none_returns_base():
    question = _question_with_translations()
    assert serialize_question_from_model(question, language=None)["text"] == "Jaka odleglosc?"
    assert serialize_question_from_model(question, language="pl")["text"] == "Jaka odleglosc?"
    assert serialize_question_from_model(question, language="xx")["text"] == "Jaka odleglosc?"
