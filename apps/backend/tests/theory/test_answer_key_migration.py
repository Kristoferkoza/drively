"""Exercises the 0011 data migration on real rows.

The suite migrates an empty database, so RunPython there rewrites nothing - it
proves the field names resolve, not that any row changes. These tests build a
question shaped the way a pre-rename database holds one and run the migration's
own forward/backward against it.

Legacy values are written with .update(), which skips choices validation the
same way rows written before the rename did.
"""

import importlib

import pytest
from django.apps import apps as django_apps

from apps.theory.models import Question, QuestionOption, QuestionScope

migration = importlib.import_module("apps.theory.migrations.0011_answer_key_english_values")

pytestmark = pytest.mark.django_db


@pytest.fixture
def legacy_question():
    """A yes/no question exactly as a pre-rename database stores it.

    Both options carry Polish keys. That matters: QuestionOption has a
    unique (question, key) constraint, so the rewrite is only safe because
    TAK->YES and NIE->NO move both rows at once and never collide. A question
    mixing "NIE" with "NO" would violate it - but no database can hold one,
    because "NO" did not exist before this migration.
    """
    question = Question.objects.create(
        external_id="legacy-answer-key",
        scope=QuestionScope.BASIC,
        points=1,
        text="Czy wolno tu zawrocic?",
        correct_answer="A",
    )
    yes_option = QuestionOption.objects.create(question=question, key="A", label="Tak", order=0)
    no_option = QuestionOption.objects.create(question=question, key="B", label="Nie", order=1)

    Question.objects.filter(pk=question.pk).update(correct_answer="TAK")
    QuestionOption.objects.filter(pk=yes_option.pk).update(key="TAK")
    QuestionOption.objects.filter(pk=no_option.pk).update(key="NIE")
    return question, yes_option, no_option


def test_forward_rewrites_polish_answer_values_to_english(legacy_question):
    question, yes_option, no_option = legacy_question

    migration.forward(django_apps, None)

    question.refresh_from_db()
    yes_option.refresh_from_db()
    no_option.refresh_from_db()
    assert question.correct_answer == "YES"
    assert yes_option.key == "YES"
    assert no_option.key == "NO"


def test_backward_restores_the_polish_values(legacy_question):
    question, yes_option, no_option = legacy_question
    migration.forward(django_apps, None)

    migration.backward(django_apps, None)

    question.refresh_from_db()
    yes_option.refresh_from_db()
    no_option.refresh_from_db()
    assert question.correct_answer == "TAK"
    assert yes_option.key == "TAK"
    assert no_option.key == "NIE"


def test_forward_leaves_letter_answers_alone(legacy_question):
    question, _, no_option = legacy_question
    QuestionOption.objects.filter(pk=no_option.pk).update(key="C")

    migration.forward(django_apps, None)

    no_option.refresh_from_db()
    assert no_option.key == "C"


def test_every_migrated_field_exists_on_its_model():
    # A typo in ANSWER_KEY_FIELDS would otherwise only surface when the
    # migration meets a database holding rows - the one case the suite,
    # which migrates an empty database, cannot reach.
    for model_name, field in migration.ANSWER_KEY_FIELDS:
        model = django_apps.get_model("theory", model_name)
        assert model._meta.get_field(field)
