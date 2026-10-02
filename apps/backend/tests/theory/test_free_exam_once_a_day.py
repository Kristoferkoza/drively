"""The day's one free exam is held by the database, not by a count a concurrent request also passes."""

import importlib
import threading
from datetime import UTC, date, datetime
from types import SimpleNamespace

import pytest
from django.apps import apps
from django.db import connection, connections

from apps.theory.exceptions import FreeExamLimitReachedError
from apps.theory.models import ExamSession
from apps.theory.services import create_exam_session
from tests.helpers.users import create_user

MIGRATION = importlib.import_module("apps.theory.migrations.0020_one_free_exam_per_user_per_day")
POSTGRES_ONLY = pytest.mark.skipif(
    connection.vendor != "postgresql",
    reason="concurrent inserts and transactional DDL need PostgreSQL",
)


@pytest.mark.django_db
def test_a_second_free_exam_the_same_day_is_refused_by_the_service(seeded_questions):
    learner = create_user("one-free-exam@example.com")
    create_exam_session(learner)

    with pytest.raises(FreeExamLimitReachedError):
        create_exam_session(learner)

    assert ExamSession.objects.filter(user=learner, free_attempt=True).count() == 1


@POSTGRES_ONLY
@pytest.mark.django_db(transaction=True, serialized_rollback=True)
def test_concurrent_free_exams_leave_exactly_one_session(seeded_questions):
    learner = create_user("racing-free-exam@example.com")
    barrier = threading.Barrier(3)
    outcomes = []
    outcomes_lock = threading.Lock()

    def attempt():
        try:
            barrier.wait(timeout=5)
            try:
                create_exam_session(learner)
                outcome = "created"
            except FreeExamLimitReachedError:
                outcome = "refused"
            # Any other failure is reported by name, so a broken run reads as one.
            except Exception as exc:  # noqa: BLE001
                outcome = type(exc).__name__
            with outcomes_lock:
                outcomes.append(outcome)
        finally:
            connections.close_all()

    threads = [threading.Thread(target=attempt) for _ in range(3)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=20)

    assert not any(thread.is_alive() for thread in threads)
    assert sorted(outcomes) == ["created", "refused", "refused"]
    assert ExamSession.objects.filter(user=learner).count() == 1


@POSTGRES_ONLY
@pytest.mark.django_db
def test_the_migration_keeps_the_earliest_free_exam_of_each_day():
    learner = create_user("history-free-exam@example.com")
    constraint = next(
        item
        for item in ExamSession._meta.constraints
        if item.name == "unique_user_free_theory_exam_per_day"
    )
    # Undone with the test's transaction: the rows below predate the constraint.
    with connection.schema_editor() as editor:
        editor.remove_constraint(ExamSession, constraint)

    def session_at(day, hour):
        return ExamSession.objects.create(
            user=learner,
            started_local_date=day,
            started_at=datetime(day.year, day.month, day.day, hour, tzinfo=UTC),
        )

    later = session_at(date(2026, 9, 1), 11)
    earliest = session_at(date(2026, 9, 1), 8)
    next_day = session_at(date(2026, 9, 2), 9)

    MIGRATION.keep_one_free_attempt_per_day(apps, SimpleNamespace())

    for session in (later, earliest, next_day):
        session.refresh_from_db()
    assert earliest.free_attempt is True
    assert later.free_attempt is False
    assert next_day.free_attempt is True
