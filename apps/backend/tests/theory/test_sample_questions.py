"""The sample set has to carry the demo on its own, because a fresh clone has no other questions."""

from collections import Counter

import pytest
from django.core.management import call_command
from django.core.management.base import CommandError
from rest_framework.test import APIClient

from apps.common.demo_seed.theory import pick_demo_questions
from apps.theory.constants import EXAM_SESSION_BLUEPRINT, TOTAL_QUESTIONS
from apps.theory.models import CatalogReleaseStatus, Question, QuestionCatalogRelease
from apps.theory.sample_questions import build_sample_theory_questions


def test_sample_covers_two_full_exams():
    available = Counter((item.scope, item.points) for item in build_sample_theory_questions())

    for entry in EXAM_SESSION_BLUEPRINT:
        assert available[(entry["scope"], entry["points"])] >= 2 * entry["count"]


def test_sample_questions_are_distinct_and_answerable():
    questions = build_sample_theory_questions()

    assert len({item.external_id for item in questions}) == len(questions)
    assert len({item.text for item in questions}) == len(questions)
    for item in questions:
        assert item.correct_answer in {option["key"] for option in item.options}


@pytest.mark.django_db
def test_command_is_repeatable_and_feeds_the_demo_seed():
    call_command("import_sample_theory_questions")
    call_command("import_sample_theory_questions")

    assert Question.objects.count() == len(build_sample_theory_questions())
    assert len(pick_demo_questions()) == TOTAL_QUESTIONS


@pytest.mark.django_db
def test_sample_is_not_attributed_to_the_ministry():
    call_command("import_sample_theory_questions")

    response = APIClient().get("/api/v1/theory/public/catalog/")

    assert response.status_code == 200
    assert "Ministerstwo" not in response.data["attribution"]
    assert "przykładowe" in response.data["attribution"]


@pytest.mark.django_db
def test_command_refuses_to_replace_the_official_catalog():
    QuestionCatalogRelease.objects.create(
        version="2026-07",
        source_file_name="katalog_072026.xlsx",
        status=CatalogReleaseStatus.PUBLISHED,
    )

    with pytest.raises(CommandError):
        call_command("import_sample_theory_questions")

    assert Question.objects.count() == 0
