import pytest
from django.conf import settings
from django.core.cache import caches

from apps.common.db_scope import global_scope
from apps.theory.constants import DEFAULT_LICENSE_CATEGORY_CODE
from apps.theory.importers import ensure_license_categories
from apps.theory.models import Question, QuestionOption
from tests.helpers.users import create_user
from tests.theory_question_seed import QUESTIONS


def pytest_configure():
    """Hash test passwords with MD5 instead of a million PBKDF2 rounds.

    Every account the helpers build gets a password, and the default hasher
    takes 0.26 s per account in the container: a 258-test sample of the
    PostgreSQL lane spent 90 of its 220 seconds hashing fixtures nobody signs
    in with (measured 2026-09-05). Set once here rather than per test: it
    covers both lanes and every fixture scope, and nothing but pytest imports
    this file, so production keeps the default.
    """
    settings.PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]


@pytest.fixture(autouse=True)
def _clear_rate_limit_cache():
    """Reset throttle counters between tests.

    Throttles persist in the cache, which would otherwise leak request counts
    across tests and make rate-limited endpoints flaky.

    Every alias, not just the default one: the counters live in `throttle`
    (SEC-11), and clearing only `default` left a `1/12h` limit already spent
    when the next test reached it.
    """
    for alias in settings.CACHES:
        caches[alias].clear()
    yield
    for alias in settings.CACHES:
        caches[alias].clear()


@pytest.fixture(autouse=True)
def _tenant_scope_declared():
    """Let tests build fixtures across schools without declaring a scope (SEC-07).

    A test *is* the scope: it constructs the world it then makes assertions
    about, usually two schools at once so it can prove one cannot see the other.
    Making all of them say `global_scope()` would add the same line 53 times and
    assert nothing about the product.

    The guard is not left untested by this, `test_tenant_scope_guard.py` turns
    it back on and proves it fires. What the guard protects is runtime code
    outside a request, and test code is not that.
    """
    with global_scope():
        yield


@pytest.fixture
def user(db):
    # Through the shared helper so the account holds the current consent
    # versions: without them the gate in DEFAULT_PERMISSION_CLASSES refuses
    # every request this fixture is used for (L26-OPER-08).
    return create_user(
        email="driver@example.com",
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
