import tempfile

import pytest
from django.conf import settings
from django.core.cache import caches
from django.db import connections

from apps.common.db_scope import global_scope
from apps.theory.constants import DEFAULT_LICENSE_CATEGORY_CODE
from apps.theory.importers import ensure_license_categories
from apps.theory.models import Question, QuestionOption
from tests.helpers.users import create_user
from tests.theory_question_seed import QUESTIONS


def pytest_configure():
    """Settings that hold for every test and never for production.

    Set once here rather than per test: it covers both lanes and every fixture
    scope, and nothing but pytest imports this file.

    Passwords are hashed with MD5 instead of a million PBKDF2 rounds. Every
    account the helpers build gets a password, and the default hasher takes
    0.26 s per account in the container: a 258-test sample of the PostgreSQL
    lane spent 90 of its 220 seconds hashing fixtures nobody signs in with
    (measured 2026-09-05).

    Caches live in memory, per process, both aliases. The settings the
    PostgreSQL lane runs with name a file cache shared across processes
    (SEC-10) and, in the compose container, the dev stack's Redis for the
    throttle counters (SEC-11). The fixture below clears every alias before
    and after each test, so on those backends the suite wiped the counters of
    the running dev stack, and under `pytest -n` one worker wiped another's
    mid-test. A test that shares state with a live service, or with a sibling
    worker, is not a test.

    Media goes to a fresh directory per process, for the same reason. On the
    base settings the demo seed wrote its images into the repository's media
    directory, where the dev stack also reads them, and under `pytest -n` two
    workers reset and rewrote the same school cover at once until one of them
    found the file gone between the existence check and the write
    (`FileNotFoundError` in `FileSystemStorage._save`, 2026-09-06).
    """
    settings.PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]
    settings.CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
            "LOCATION": "drively-tests",
        },
    }
    settings.CACHES["throttle"] = settings.CACHES["default"]
    settings.MEDIA_ROOT = tempfile.mkdtemp(prefix="drively-test-media-")
    settings.PRIVATE_MEDIA_ROOT = tempfile.mkdtemp(prefix="drively-test-private-media-")


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_teardown(item):
    """Put the migration rows back after a transactional test has flushed them.

    A `transaction=True` test ends with a flush of every table, the rows the
    data migrations wrote included, and Django restores those only at the
    start of the *next* such test, on the assumption that they all run last.
    pytest-django keeps that order within one process; `pytest -n --dist
    worksteal` does not: an idle worker takes the transactional tests from the
    end of a busy worker's queue and ordinary tests after them, which then
    found no licence categories and no payment catalog (38 failures, all on
    one worker, 2026-09-06). Django serialized the freshly migrated database
    when it created it, which is what `serialized_rollback` reads, so load
    that back right after the flush, for whichever test comes next.
    """
    yield
    marker = item.get_closest_marker("django_db")
    if marker is None:
        return
    transactional = marker.kwargs.get("transaction", bool(marker.args and marker.args[0]))
    blocker = item.funcargs.get("django_db_blocker")
    if not transactional or blocker is None:
        return
    with blocker.unblock():
        for connection in connections.all():
            contents = getattr(connection, "_test_serialized_contents", None)
            if contents:
                connection.creation.deserialize_db_from_string(contents)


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
