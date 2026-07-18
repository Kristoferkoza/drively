"""Regression tests for L26-LIFE-02: training records survive every cascade.

Training documentation is kept because the law requires it (§ 18 of Dz.U. 2018
poz. 1885), not because a user consented to it. Destroying it must therefore be
a deliberate, separately authorized act — never a side effect of removing a
user, a school or a lesson. These tests pin the schema-level guarantee: every
such delete raises ``ProtectedError`` and leaves the records in place.
"""

import pytest
from django.contrib.auth import get_user_model
from django.db.models import ProtectedError

from apps.schools.models import (
    DrivingLesson,
    DrivingSchool,
    LessonDocumentationAuditLog,
    LessonOfficialEntry,
    SchoolStaffMembership,
)
from apps.schools.models.choices import LessonDocumentationAuditAction
from apps.schools.services.lesson_documentation import ensure_lesson_completion_documentation
from tests.helpers.schools import create_lesson_fixture

pytestmark = pytest.mark.django_db


def _document(lesson, user):
    """Complete `lesson` and return its official entry."""
    lesson.status = "COMPLETED"
    lesson.completion_note = "Jazda miejska."
    lesson.completed_by = user
    lesson.completed_at = lesson.ends_at
    lesson.save(
        update_fields=["status", "completion_note", "completed_by", "completed_at", "updated_at"]
    )
    official_entry, _teaching_note = ensure_lesson_completion_documentation(
        lesson=lesson, created_by=user
    )
    return official_entry


def test_deleting_student_user_with_lesson_entry_is_protected():
    student, instructor_user, _school, _enrollment, _membership, lesson = create_lesson_fixture()
    _document(lesson, instructor_user)

    with pytest.raises(ProtectedError):
        student.delete()

    assert LessonOfficialEntry.objects.filter(lesson=lesson).exists()
    assert get_user_model().objects.filter(pk=student.pk).exists()


def test_deleting_school_with_lesson_entry_is_protected():
    _student, instructor_user, school, _enrollment, _membership, lesson = create_lesson_fixture()
    _document(lesson, instructor_user)

    with pytest.raises(ProtectedError):
        school.delete()

    assert LessonOfficialEntry.objects.filter(lesson=lesson).exists()
    assert DrivingSchool.objects.filter(pk=school.pk).exists()


def test_deleting_lesson_with_official_entry_is_protected():
    _student, instructor_user, _school, _enrollment, _membership, lesson = create_lesson_fixture()
    _document(lesson, instructor_user)

    with pytest.raises(ProtectedError):
        lesson.delete()

    assert DrivingLesson.objects.filter(pk=lesson.pk).exists()
    assert LessonOfficialEntry.objects.filter(lesson=lesson).exists()


def test_deleting_lesson_with_only_audit_log_is_protected():
    """A lesson can be logged as viewed before it is ever documented.

    Protecting the official entry alone would leave those append-only access
    logs reachable by cascade, so the audit log carries its own protection.
    """
    _student, instructor_user, school, _enrollment, membership, lesson = create_lesson_fixture()
    LessonDocumentationAuditLog.objects.create(
        school=school,
        lesson=lesson,
        membership=membership,
        actor=instructor_user,
        action=LessonDocumentationAuditAction.VIEWED,
    )
    assert not LessonOfficialEntry.objects.filter(lesson=lesson).exists()

    with pytest.raises(ProtectedError):
        lesson.delete()

    assert LessonDocumentationAuditLog.objects.filter(lesson=lesson).exists()


def test_deleting_instructor_user_keeps_membership_and_journal_link():
    _student, instructor_user, _school, _enrollment, membership, lesson = create_lesson_fixture()
    _document(lesson, instructor_user)

    with pytest.raises(ProtectedError):
        instructor_user.delete()

    membership.refresh_from_db()
    lesson.refresh_from_db()
    assert SchoolStaffMembership.objects.filter(pk=membership.pk).exists()
    assert lesson.instructor_id == membership.pk
