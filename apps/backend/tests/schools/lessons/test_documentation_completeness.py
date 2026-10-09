"""The pure completeness validator."""

from datetime import timedelta
from decimal import Decimal

import pytest
from django.utils import timezone

from apps.schools.models import DrivingLessonStatus
from apps.schools.services.lesson_documentation import (
    CompletenessStatus,
    ensure_lesson_completion_documentation,
    evaluate_enrollment_documentation_completeness,
)
from apps.schools.services.lesson_documentation.completeness import _entry_issues
from tests.helpers.schools import create_driving_lesson, create_lesson_fixture

pytestmark = pytest.mark.django_db


def _complete_lesson(lesson, user):
    lesson.status = DrivingLessonStatus.COMPLETED
    lesson.completion_note = "Test."
    lesson.completed_by = user
    lesson.completed_at = lesson.ends_at
    lesson.save(
        update_fields=["status", "completion_note", "completed_by", "completed_at", "updated_at"]
    )
    entry, _note = ensure_lesson_completion_documentation(lesson=lesson, created_by=user)
    return entry


def _make_ready_setup():
    _student, instructor_user, school, enrollment, instructor, lesson = create_lesson_fixture()
    school.registry_number = "OSK/123/2026"
    school.registry_authority = "Starosta Krakowski"
    school.save(update_fields=["registry_number", "registry_authority"])
    instructor.instructor_record_number = "INS-0099"
    instructor.save(update_fields=["instructor_record_number"])
    lesson.vehicle.registration_number = "KR12345"
    lesson.vehicle.save(update_fields=["registration_number"])
    # The shared fixture books 90 minutes as 2,00 units; a ready card needs them to agree.
    lesson.practice_units = Decimal("1.50")
    lesson.save(update_fields=["practice_units"])

    entry = _complete_lesson(lesson, instructor_user)
    entry.kilometers = Decimal("12.5")
    entry.instructor_signed_at = entry.ended_at
    entry.instructor_signature_method = "SESSION_CONFIRMATION"
    entry.student_signed_at = entry.ended_at
    entry.student_signature_method = "PAPER"
    entry.save(
        update_fields=[
            "kilometers",
            "instructor_signed_at",
            "instructor_signature_method",
            "student_signed_at",
            "student_signature_method",
            "updated_at",
        ]
    )
    return enrollment, entry


_NULLABLE_FIELDS = ("instructor_signed_at", "student_signed_at", "kilometers")


def _clear(entry, field_name):
    setattr(entry, field_name, None if field_name in _NULLABLE_FIELDS else "")
    entry.save(update_fields=[field_name, "updated_at"])


def _bump_duration(entry):
    entry.duration_minutes = entry.duration_minutes + 30
    entry.save(update_fields=["duration_minutes", "updated_at"])


def _mutate(entry, field_name):
    if field_name == "duration":
        _bump_duration(entry)
    else:
        _clear(entry, field_name)


def test_fully_documented_entry_is_ready():
    enrollment, entry = _make_ready_setup()
    result = evaluate_enrollment_documentation_completeness(enrollment=enrollment, entries=[entry])
    assert result.status == CompletenessStatus.READY
    assert result.issues == []


@pytest.mark.parametrize(
    ("field_name", "expected_code", "expected_status"),
    [
        ("instructor_signed_at", "MISSING_INSTRUCTOR_SIGNATURE", CompletenessStatus.BLOCKED),
        ("student_signed_at", "MISSING_STUDENT_SIGNATURE", CompletenessStatus.BLOCKED),
        ("vehicle_registration_snapshot", "MISSING_VEHICLE", CompletenessStatus.BLOCKED),
        (
            "instructor_record_number_snapshot",
            "MISSING_INSTRUCTOR_RECORD_NUMBER",
            CompletenessStatus.BLOCKED,
        ),
        ("kilometers", "MISSING_KILOMETERS", CompletenessStatus.WARNING),
        ("duration", "INCONSISTENT_DURATION", CompletenessStatus.BLOCKED),
    ],
)
def test_single_entry_gap_produces_expected_status_and_code(
    field_name, expected_code, expected_status
):
    enrollment, entry = _make_ready_setup()
    _mutate(entry, field_name)

    result = evaluate_enrollment_documentation_completeness(enrollment=enrollment, entries=[entry])

    assert result.status == expected_status
    assert [issue.code for issue in result.issues] == [expected_code]
    issue = result.issues[0]
    assert issue.record_type == "official_entry"
    assert issue.record_id == str(entry.uuid)
    assert issue.message


def test_missing_school_header_data_is_blocked():
    enrollment, entry = _make_ready_setup()
    enrollment.school.registry_number = ""
    enrollment.school.registry_authority = ""
    enrollment.school.save(update_fields=["registry_number", "registry_authority"])

    result = evaluate_enrollment_documentation_completeness(enrollment=enrollment, entries=[entry])

    assert result.status == CompletenessStatus.BLOCKED
    assert [issue.code for issue in result.issues] == ["MISSING_SCHOOL_HEADER_DATA"]
    issue = result.issues[0]
    assert issue.record_type == "school"
    assert issue.record_id == str(enrollment.school.uuid)
    assert "numer w ewidencji szkół" in issue.message
    assert "organ prowadzący ewidencję" in issue.message


def test_completed_lesson_without_official_entry_is_blocked():
    enrollment, entry = _make_ready_setup()
    lesson = entry.lesson
    second_lesson = create_driving_lesson(
        enrollment=enrollment,
        school=enrollment.school,
        instructor=lesson.instructor,
        vehicle=lesson.vehicle,
        category=lesson.category,
        status=DrivingLessonStatus.COMPLETED,
        starts_at=lesson.starts_at + timedelta(days=1),
        ends_at=lesson.ends_at + timedelta(days=1),
        practice_units=Decimal("2.00"),
    )

    result = evaluate_enrollment_documentation_completeness(
        enrollment=enrollment,
        entries=[entry],
        lessons_missing_official_entry=[second_lesson],
    )

    assert result.status == CompletenessStatus.BLOCKED
    assert [issue.code for issue in result.issues] == ["LESSON_WITHOUT_OFFICIAL_ENTRY"]
    issue = result.issues[0]
    assert issue.record_type == "lesson"
    assert issue.record_id == str(second_lesson.uuid)


def test_entry_with_pending_amendment_is_blocked():
    enrollment, entry = _make_ready_setup()
    result = evaluate_enrollment_documentation_completeness(
        enrollment=enrollment,
        entries=[entry],
        entries_with_pending_amendment={entry.uuid},
    )

    assert result.status == CompletenessStatus.BLOCKED
    assert [issue.code for issue in result.issues] == ["PENDING_AMENDMENT"]


def test_multiple_simultaneous_gaps_are_all_reported():
    enrollment, entry = _make_ready_setup()
    _clear(entry, "instructor_signed_at")
    _clear(entry, "kilometers")
    result = evaluate_enrollment_documentation_completeness(enrollment=enrollment, entries=[entry])

    assert result.status == CompletenessStatus.BLOCKED
    assert {issue.code for issue in result.issues} == {
        "MISSING_INSTRUCTOR_SIGNATURE",
        "MISSING_KILOMETERS",
    }


def test_enrollment_without_any_entries_is_blocked():
    _student, _instructor_user, school, enrollment, _instructor, _lesson = create_lesson_fixture()
    school.registry_number = "OSK/123/2026"
    school.registry_authority = "Starosta Krakowski"
    school.save(update_fields=["registry_number", "registry_authority"])
    result = evaluate_enrollment_documentation_completeness(enrollment=enrollment, entries=[])

    assert result.status == CompletenessStatus.BLOCKED
    assert [issue.code for issue in result.issues] == ["NO_OFFICIAL_ENTRIES"]
    issue = result.issues[0]
    assert issue.record_type == "enrollment"
    assert issue.record_id == str(enrollment.uuid)


def _lesson_label(started_at):
    local = timezone.localtime(started_at)
    return f"Jazda z {local:%d.%m.%Y}, {local:%H:%M}"


def test_entry_issues_name_the_lesson_they_belong_to():
    _enrollment, entry = _make_ready_setup()
    entry.instructor_signed_at = None
    entry.student_signed_at = None
    entry.kilometers = None

    issues = _entry_issues(entry, has_pending_amendment=False)

    label = _lesson_label(entry.started_at)
    assert [issue.code for issue in issues] == [
        "MISSING_INSTRUCTOR_SIGNATURE",
        "MISSING_STUDENT_SIGNATURE",
        "MISSING_KILOMETERS",
    ]
    for issue in issues:
        assert issue.subject == label
        assert issue.message.startswith(f"{label}: ")
        # A sentence break, never a hyphen standing in for a dash.
        assert " - " not in issue.message


def test_lesson_without_entry_names_its_date_and_hour():
    enrollment, entry = _make_ready_setup()
    lesson = entry.lesson
    later = create_driving_lesson(
        enrollment=enrollment,
        school=enrollment.school,
        instructor=lesson.instructor,
        vehicle=lesson.vehicle,
        category=lesson.category,
        status=DrivingLessonStatus.COMPLETED,
        starts_at=lesson.starts_at + timedelta(days=1),
        ends_at=lesson.ends_at + timedelta(days=1),
        practice_units=Decimal("2.00"),
    )

    result = evaluate_enrollment_documentation_completeness(
        enrollment=enrollment, entries=[entry], lessons_missing_official_entry=[later]
    )

    [issue] = result.issues
    assert issue.message == (
        f"{_lesson_label(later.starts_at)}: zakończona jazda nie ma wpisu oficjalnego. "
        "Utwórz wpis przed eksportem."
    )


def test_practice_units_out_of_line_with_the_duration_block_the_card_and_name_the_lesson():
    enrollment, entry = _make_ready_setup()
    entry.practice_units = Decimal("9.75")

    result = evaluate_enrollment_documentation_completeness(enrollment=enrollment, entries=[entry])

    assert result.status == CompletenessStatus.BLOCKED
    issue = next(i for i in result.issues if i.code == "INCONSISTENT_PRACTICE_UNITS")
    assert issue.severity == "blocked"
    assert issue.record_id == str(entry.uuid)
    assert issue.message == (
        f"{_lesson_label(entry.started_at)}: jednostki praktyczne (9,75 godz.) nie zgadzają "
        "się z godzinami jazdy (1,5 godz.). Popraw wpis."
    )


def test_practice_units_matching_the_duration_raise_nothing():
    _enrollment, entry = _make_ready_setup()
    entry.practice_units = Decimal("1.50")

    issues = _entry_issues(entry, has_pending_amendment=False)

    assert "INCONSISTENT_PRACTICE_UNITS" not in [issue.code for issue in issues]
