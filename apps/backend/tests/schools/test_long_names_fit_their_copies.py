"""A full name can be 301 characters, and every copy of it is cut to its column instead of a 500."""

import pytest

from apps.schools.services.course_closure import close_course_enrollment
from apps.schools.services.lesson_documentation import ensure_lesson_completion_documentation
from tests.helpers.schools import create_lesson_fixture

pytestmark = pytest.mark.django_db


def give_the_longest_name(user, letter):
    user.first_name = letter * 150
    user.last_name = letter * 150
    user.save(update_fields=["first_name", "last_name"])


def test_documenting_a_lesson_and_closing_the_course_keep_the_longest_names():
    student, instructor_user, _school, enrollment, instructor, lesson = create_lesson_fixture()
    give_the_longest_name(student, "a")
    give_the_longest_name(instructor_user, "b")
    enrollment.assigned_instructor = instructor
    enrollment.save(update_fields=["assigned_instructor"])
    lesson.status = "COMPLETED"
    lesson.completed_by = instructor_user
    lesson.completed_at = lesson.ends_at
    lesson.save(update_fields=["status", "completed_by", "completed_at", "updated_at"])

    entry, _ = ensure_lesson_completion_documentation(lesson=lesson, created_by=instructor_user)
    close_course_enrollment(enrollment, reason="INTERRUPTED", closed_by=instructor_user)

    entry.refresh_from_db()
    enrollment.refresh_from_db()
    assert entry.student_name_snapshot == f"{'a' * 150} {'a' * 150}"[:255]
    assert entry.instructor_name_snapshot == f"{'b' * 150} {'b' * 150}"[:255]
    assert enrollment.student_name == f"{'a' * 150} {'a' * 150}"[:255]
    assert enrollment.closed_instructor_name == f"{'b' * 150} {'b' * 150}"[:255]
