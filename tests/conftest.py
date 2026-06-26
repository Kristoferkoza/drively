import pytest
from django.contrib.auth import get_user_model
from django.core.cache import cache

from apps.theory.constants import DEFAULT_LICENSE_CATEGORY_CODE
from apps.theory.importers import ensure_license_categories
from apps.theory.models import Question, QuestionOption
from tests.theory_question_seed import QUESTIONS


@pytest.fixture(autouse=True)
def _clear_rate_limit_cache():
    """Reset throttle counters between tests.

    DRF throttles persist in the process-local cache, which would otherwise
    leak request counts across tests and make rate-limited endpoints flaky.
    """
    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def user(db):
    return get_user_model().objects.create_user(
        email="driver@example.com",
        password="StrongPass123!",
        first_name="Jan",
        last_name="Kierowca",
    )


@pytest.fixture
def seeded_questions(db):
    ensure_license_categories()

    for item in QUESTIONS:
        options_data = item["options"]
        data = {key: value for key, value in item.items() if key != "options"}
        question, _ = Question.objects.update_or_create(
            external_id=data["external_id"],
            defaults=data,
        )
        question.license_categories.set([DEFAULT_LICENSE_CATEGORY_CODE])
        question.options.all().delete()
        QuestionOption.objects.bulk_create(
            QuestionOption(question=question, **option_data) for option_data in options_data
        )
    return Question.objects.all()
