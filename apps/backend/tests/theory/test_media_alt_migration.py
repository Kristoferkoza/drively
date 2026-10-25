"""Runs the 0021 data migration forward and backward on rows an earlier import wrote,
since migrating an empty test database rewrites nothing.
"""

import importlib

import pytest
from django.apps import apps as django_apps

from apps.theory.models import Question, QuestionScope

migration = importlib.import_module("apps.theory.migrations.0021_media_alt_without_question_number")

pytestmark = pytest.mark.django_db


def create_question(external_id: str, media_alt: str) -> Question:
    return Question.objects.create(
        external_id=external_id,
        scope=QuestionScope.BASIC,
        points=1,
        text="Czy wolno tu zawrócić?",
        correct_answer="A",
        media_alt=media_alt,
    )


def test_forward_drops_the_question_number_from_the_alt_text():
    question = create_question("1234", "Materiał do pytania 1234")

    migration.drop_question_number(django_apps, None)

    question.refresh_from_db()
    assert question.media_alt == "Materiał do pytania"


def test_forward_leaves_an_alt_written_by_hand_alone():
    question = create_question("1234", "Materiał do pytania, znak A-7")

    migration.drop_question_number(django_apps, None)

    question.refresh_from_db()
    assert question.media_alt == "Materiał do pytania, znak A-7"


def test_forward_leaves_a_question_without_media_alone():
    question = create_question("no-media", "")

    migration.drop_question_number(django_apps, None)

    question.refresh_from_db()
    assert question.media_alt == ""


def test_backward_puts_the_question_number_back():
    question = create_question("1234", "Materiał do pytania 1234")
    migration.drop_question_number(django_apps, None)

    migration.restore_question_number(django_apps, None)

    question.refresh_from_db()
    assert question.media_alt == "Materiał do pytania 1234"
