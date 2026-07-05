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
