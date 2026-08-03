"""L26-RUN-06: a seed that cannot finish must not start.

Without the official theory catalog the seed used to write twenty-seven schools
and seventy-eight offers, then raise. That leaves a database which looks seeded,
has nobody to log in as, and says nothing about why - and "clean machine" is
exactly the scenario where somebody meets it for the first time.

These tests hold the order: the precondition is read-only, it runs before the
first write, and its message names the file and the command that produces it.
"""

import pytest
from django.core.management.base import CommandError

from apps.common.demo_seed.runner import (
    CATALOG_MISSING_MESSAGE,
    assert_demo_questions_available,
    seed_demo_data,
)
from apps.schools.models import DrivingSchool
from apps.theory.models import Question

pytestmark = pytest.mark.django_db


def _seed():
    seed_demo_data(
        skip_offers=False,
        with_admin=False,
        with_synthetic_school_data=False,
    )


def test_an_empty_catalog_stops_the_seed_before_a_single_school_is_written():
    assert Question.objects.count() == 0

    with pytest.raises(CommandError):
        _seed()

    assert DrivingSchool.objects.count() == 0, (
        "the seed wrote schools before checking whether it could finish"
    )


def test_the_message_names_the_file_and_the_command_that_imports_it():
    with pytest.raises(CommandError) as error:
        assert_demo_questions_available()

    message = str(error.value)
    assert "import_theory_questions" in message
    assert ".xlsx" in message
    assert "docs/development/theory-question-import.md" in message
    assert message == CATALOG_MISSING_MESSAGE


def test_a_partial_catalog_is_refused_with_a_different_reason(seeded_questions):
    """Imported but unusable is not the same problem as not imported.

    The blueprint picker gets there first and says which scope and how many
    points fall short, which is more useful than anything this layer could add.
    What matters here is only that the two failures do not read alike.
    """

    Question.objects.update(points=1)

    with pytest.raises(CommandError) as error:
        assert_demo_questions_available()

    message = str(error.value)
    assert message != CATALOG_MISSING_MESSAGE
    assert "Required" in message and "found" in message


def test_a_usable_catalog_returns_the_questions_it_checked(seeded_questions):
    questions = assert_demo_questions_available()

    assert questions
    assert all(question.is_active for question in questions)
