"""L26-LIFE-02: the two retention regimes of § 18 (Dz.U. 2018 poz. 1885).

The lesson card is destroyed 24 months after its last entry; the record book
outlives it for ten years and must receive the hours first (§ 18 ust. 3).
"""

from datetime import timedelta

import pytest
from django.core.management import call_command
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.schools.models import (
    CourseEnrollment,
    DrivingLesson,
    LessonDocumentationAuditLog,
    LessonOfficialEntry,
)
from apps.schools.models.choices import LessonDocumentationAuditAction
from apps.schools.selectors.lesson_documentation import (
    enrollment_lessons_missing_official_entry,
)
from apps.schools.services.lesson_documentation import ensure_lesson_completion_documentation
from apps.schools.services.lesson_documentation.retention import destroy_expired_lesson_cards
from tests.helpers.schools import create_lesson_fixture

pytestmark = pytest.mark.django_db


def _document(lesson, user, *, created_at=None, duration_minutes=90):
    """Complete `lesson` and return its official entry, aged to `created_at`."""
    lesson.status = "COMPLETED"
    lesson.completion_note = "Jazda miejska."
    lesson.completed_by = user
    lesson.completed_at = lesson.ends_at
    lesson.save(
        update_fields=["status", "completion_note", "completed_by", "completed_at", "updated_at"]
    )
    entry, _note = ensure_lesson_completion_documentation(lesson=lesson, created_by=user)
    fields = {"duration_minutes": duration_minutes}
    if created_at is not None:
        fields["created_at"] = created_at
    LessonOfficialEntry.objects.filter(pk=entry.pk).update(**fields)
    entry.refresh_from_db()
    return entry


def _aged(months):
    return timezone.now() - timedelta(days=30 * months)


def test_card_within_24_months_is_not_destroyed():
    _student, instructor, _school, enrollment, _m, lesson = create_lesson_fixture()
    _document(lesson, instructor, created_at=_aged(23))

    assert destroy_expired_lesson_cards() == 0

    assert LessonOfficialEntry.objects.filter(enrollment=enrollment).exists()
    enrollment.refresh_from_db()
    assert enrollment.record_book_practice_minutes == 0
    assert enrollment.hours_carried_over_at is None


def test_expired_card_is_destroyed_and_hours_reach_the_record_book():
    _student, instructor, _school, enrollment, _m, lesson = create_lesson_fixture()
    _document(lesson, instructor, created_at=_aged(30), duration_minutes=120)

    assert destroy_expired_lesson_cards() == 1

    assert not LessonOfficialEntry.objects.filter(enrollment=enrollment).exists()
    enrollment.refresh_from_db()
    assert enrollment.record_book_practice_minutes == 120
    assert enrollment.hours_carried_over_at is not None


def test_record_book_row_survives_destruction_of_its_card():
    """The card lives 24 months, the book ten years - it must outlive the card."""
    _student, instructor, _school, enrollment, _m, lesson = create_lesson_fixture()
    _document(lesson, instructor, created_at=_aged(30))

    destroy_expired_lesson_cards()

    assert CourseEnrollment.objects.filter(pk=enrollment.pk).exists()


def test_one_recent_entry_keeps_the_whole_card_alive():
    """The clock runs from the last entry of the card, not from each entry."""
    _student, instructor, _school, enrollment, _m, lesson = create_lesson_fixture()
    _document(lesson, instructor, created_at=_aged(30))
    recent = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=lesson.school,
        instructor=lesson.instructor,
        vehicle=lesson.vehicle,
        category=lesson.category,
        starts_at=lesson.starts_at + timedelta(days=1),
        ends_at=lesson.ends_at + timedelta(days=1),
        practice_units=2,
    )
    _document(recent, instructor, created_at=_aged(1))

    assert destroy_expired_lesson_cards() == 0

    assert LessonOfficialEntry.objects.filter(enrollment=enrollment).count() == 2


def test_entry_without_enrollment_is_never_destroyed():
    """Nowhere to write the hours, so the entry stays - fail-closed."""
    _student, instructor, _school, _enrollment, _m, lesson = create_lesson_fixture()
    entry = _document(lesson, instructor, created_at=_aged(60))
    LessonOfficialEntry.objects.filter(pk=entry.pk).update(enrollment=None)

    assert destroy_expired_lesson_cards() == 0

    assert LessonOfficialEntry.objects.filter(pk=entry.pk).exists()


def test_second_run_is_idempotent_and_does_not_double_count():
    _student, instructor, _school, enrollment, _m, lesson = create_lesson_fixture()
    _document(lesson, instructor, created_at=_aged(30), duration_minutes=90)

    destroy_expired_lesson_cards()
    assert destroy_expired_lesson_cards() == 0

    enrollment.refresh_from_db()
    assert enrollment.record_book_practice_minutes == 90


def test_destroyed_card_cannot_be_rebuilt_from_the_surviving_lesson():
    """The lesson is operational and outlives its card.

    Without a guard, `ensure_lesson_completion_documentation` would rebuild the
    entry from it, so a single read of the export payload would undo a legally
    mandated destruction.
    """
    _student, instructor, _school, enrollment, _m, lesson = create_lesson_fixture()
    _document(lesson, instructor, created_at=_aged(30))
    destroy_expired_lesson_cards()

    with pytest.raises(ValidationError):
        ensure_lesson_completion_documentation(lesson=lesson, created_by=instructor)

    assert not LessonOfficialEntry.objects.filter(enrollment=enrollment).exists()


def test_hours_are_not_counted_twice_after_an_attempted_rebuild():
    """A rebuilt entry would carry a fresh timestamp and expire again."""
    _student, instructor, _school, enrollment, _m, lesson = create_lesson_fixture()
    _document(lesson, instructor, created_at=_aged(30), duration_minutes=90)
    destroy_expired_lesson_cards()

    with pytest.raises(ValidationError):
        ensure_lesson_completion_documentation(lesson=lesson, created_by=instructor)
    destroy_expired_lesson_cards()

    enrollment.refresh_from_db()
    assert enrollment.record_book_practice_minutes == 90


def test_audit_log_survives_destruction_and_records_it():
    """§ 18 orders the card destroyed, not the access journal."""
    _student, instructor, school, _enrollment, membership, lesson = create_lesson_fixture()
    entry = _document(lesson, instructor, created_at=_aged(30))
    LessonDocumentationAuditLog.objects.create(
        school=school,
        lesson=lesson,
        official_entry=entry,
        membership=membership,
        actor=instructor,
        action=LessonDocumentationAuditAction.OFFICIAL_ENTRY_EXPORTED,
    )

    destroy_expired_lesson_cards()

    logs = LessonDocumentationAuditLog.objects.filter(lesson=lesson)
    assert logs.filter(action=LessonDocumentationAuditAction.OFFICIAL_ENTRY_EXPORTED).exists()
    assert logs.filter(action=LessonDocumentationAuditAction.OFFICIAL_ENTRY_DESTROYED).exists()


def test_destroyed_card_is_not_reported_as_a_missing_entry():
    """Otherwise the panel asks the office to rebuild what was just destroyed."""
    _student, instructor, _school, enrollment, _m, lesson = create_lesson_fixture()
    _document(lesson, instructor, created_at=_aged(30))
    destroy_expired_lesson_cards()

    missing = enrollment_lessons_missing_official_entry(enrollment=enrollment)

    assert lesson.status == "COMPLETED"
    assert not missing.exists()


def test_dry_run_reports_due_cards_without_destroying(capsys):
    _student, instructor, _school, enrollment, _m, lesson = create_lesson_fixture()
    _document(lesson, instructor, created_at=_aged(30))

    call_command("destroy_expired_lesson_cards", "--dry-run")

    assert "1 lesson card(s) due" in capsys.readouterr().out
    assert LessonOfficialEntry.objects.filter(enrollment=enrollment).exists()


def test_command_destroys_and_reports(capsys):
    _student, instructor, _school, enrollment, _m, lesson = create_lesson_fixture()
    _document(lesson, instructor, created_at=_aged(30))

    call_command("destroy_expired_lesson_cards")

    assert "Destroyed 1" in capsys.readouterr().out
    assert not LessonOfficialEntry.objects.filter(enrollment=enrollment).exists()
