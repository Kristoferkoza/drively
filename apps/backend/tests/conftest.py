import tempfile

import pytest
from django.conf import settings
from django.core.cache import caches
from django.core.management import call_command
from django.db import connections
from django.test import override_settings

from apps.common.db_scope import global_scope
from apps.theory.constants import DEFAULT_LICENSE_CATEGORY_CODE
from apps.theory.importers import ensure_license_categories
from apps.theory.models import Question, QuestionOption
from tests.helpers.users import create_user
from tests.theory_question_seed import QUESTIONS

TEST_JWT_SIGNING_KEY = "drively-tests-sign-their-jwts-with-a-key-of-at-least-32-bytes"


def pytest_configure():
    """Settings that hold for every test and never for production. MD5 hashing, because PBKDF2
    spent 40% of a PostgreSQL sample on fixtures; in-memory caches and a fresh media directory
    per process, because shared ones let the suite wipe the dev stack and workers collide.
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
    # The dev key is 22 bytes; HS256 wants 32 (RFC 7518 3.2). The signal rebuilds simplejwt's settings.
    override_settings(
        SIMPLE_JWT={**settings.SIMPLE_JWT, "SIGNING_KEY": TEST_JWT_SIGNING_KEY}
    ).enable()


@pytest.hookimpl(hookwrapper=True)
def pytest_runtest_teardown(item, nextitem):
    """Put the migration rows back after a transactional test flushed them, for the tests that
    merely run after it (worksteal moves both onto one worker). The tables are emptied first:
    the snapshot carries primary keys and lands cleanly only on empty tables.
    """
    yield
    # After the last test the session teardown has already pointed the connection back at
    # the development database, and a flush there empties it; no test is left to restore for.
    if nextitem is None:
        return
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
            if not contents:
                continue
            # Cascade, because the tables reference each other and PostgreSQL
            # refuses to truncate one that a foreign key still points at.
            call_command(
                "flush",
                verbosity=0,
                interactive=False,
                database=connection.alias,
                reset_sequences=False,
                allow_cascade=True,
                inhibit_post_migrate=True,
            )
            connection.creation.deserialize_db_from_string(contents)


@pytest.fixture(autouse=True)
def _clear_rate_limit_cache():
    """Reset throttle counters between tests, in every alias: the counters live in `throttle`,
    and clearing only `default` leaked a spent limit into the next test.
    """
    for alias in settings.CACHES:
        caches[alias].clear()
    yield
    for alias in settings.CACHES:
        caches[alias].clear()


@pytest.fixture(autouse=True)
def _tenant_scope_declared():
    """Let tests build fixtures across schools without declaring a scope: a test is the scope,
    usually two schools at once. `test_tenant_scope_guard.py` turns the guard back on.
    """
    with global_scope():
        yield


@pytest.fixture
def user(db):
    # Through the shared helper so the account holds the current consent
    # versions: without them the gate in DEFAULT_PERMISSION_CLASSES refuses
    # every request this fixture is used for.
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
