"""Row level security for the office task queue (audit of 2026-08-12, 0102).

The plain school predicate is already proven behaviourally by learner inquiries
in `test_row_level_security.py`; this re-checks it end to end on `OfficeTask` so
its floor is not merely declared but observed to hold, and to refuse a write.
"""

import pytest
from django.db import ProgrammingError, connection, transaction

from apps.common.db_scope import (
    enter_restricted_role,
    leave_restricted_role,
    set_current_school,
)
from apps.schools.models import OfficeTask
from tests.helpers.schools import create_school

pytestmark = [
    pytest.mark.django_db,
    pytest.mark.skipif(
        connection.vendor != "postgresql",
        reason="Row level security does not exist on the SQLite fast lane.",
    ),
]


def _row_level_security_enabled(table: str) -> bool:
    with connection.cursor() as cursor:
        cursor.execute("SELECT relrowsecurity FROM pg_class WHERE relname = %s", [table])
        row = cursor.fetchone()
    return bool(row and row[0])


@pytest.fixture
def two_schools():
    school_a = create_school("OSK A")
    school_b = create_school("OSK B")
    # Created as the owner (outside the restricted role), so the rows exist to be
    # filtered; a task in each school is the whole point of the leak test.
    task_a = OfficeTask.objects.create(school=school_a, title="Zadanie A")
    task_b = OfficeTask.objects.create(school=school_b, title="Zadanie B")
    return school_a, school_b, task_a, task_b


@pytest.fixture
def restricted():
    enter_restricted_role()
    yield
    leave_restricted_role()


def test_office_tasks_have_row_level_security_enabled():
    assert _row_level_security_enabled("schools_officetask")


def test_office_tasks_are_unreadable_without_a_scope(two_schools, restricted):
    assert OfficeTask.objects.count() == 0


def test_an_office_task_query_cannot_leak_another_school(two_schools, restricted):
    school_a, _school_b, task_a, _task_b = two_schools
    set_current_school(school_a.id)

    assert list(OfficeTask.objects.values_list("id", flat=True)) == [task_a.id]


def test_an_office_task_cannot_be_written_into_another_school(two_schools, restricted):
    school_a, school_b, _task_a, _task_b = two_schools
    set_current_school(school_a.id)

    with pytest.raises(ProgrammingError), transaction.atomic():
        OfficeTask.objects.create(school=school_b, title="Zadanie obcej szkoły")


def test_an_office_task_is_writable_into_the_current_school(two_schools, restricted):
    """The floor must not block the path it exists to protect: a staff member
    creating a task for their own school, the scope the request already proved."""
    school_a, _school_b, _task_a, _task_b = two_schools
    set_current_school(school_a.id)

    task = OfficeTask.objects.create(school=school_a, title="Nowe zadanie A")

    assert task.pk is not None
