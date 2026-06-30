import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    LessonOfficialEntry,
    LessonOfficialEntryStatus,
    LessonTeachingNote,
    LessonTeachingNoteVisibility,
    SchoolStaffMembership,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_lesson_fixture, create_user

pytestmark = pytest.mark.django_db


def test_completion_creates_structured_lesson_documentation():
    _student, _instructor_user, school, enrollment, instructor, lesson = create_lesson_fixture()
    instructor.instructor_record_number = "EWI-KR-0007"
    instructor.save(update_fields=["instructor_record_number", "updated_at"])
    lesson.vehicle.registration_number = "KR 123AB"
    lesson.vehicle.save(update_fields=["registration_number"])

    manager = create_user("lesson-docs-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/complete/",
        {"completionNote": "Do powtórzenia obserwacja martwego pola przed zmianą pasa."},
        format="json",
    )

    assert response.status_code == 200
    official_entry = LessonOfficialEntry.objects.get(lesson=lesson)
    assert official_entry.school == school
    assert official_entry.enrollment == enrollment
    assert official_entry.status == LessonOfficialEntryStatus.COMPLETED
    assert official_entry.student_name_snapshot == "Lena Kursantka"
    assert official_entry.category_snapshot == "B"
    assert official_entry.vehicle_registration_snapshot == "KR 123AB"
    assert official_entry.instructor_name_snapshot == "Adam Instruktor"
    assert official_entry.instructor_record_number_snapshot == "EWI-KR-0007"
    assert official_entry.duration_minutes == 90
    assert official_entry.practice_units == lesson.practice_units
    assert official_entry.created_by == manager

    teaching_note = LessonTeachingNote.objects.get(lesson=lesson)
    assert teaching_note.visibility == LessonTeachingNoteVisibility.STAFF_ONLY
    assert teaching_note.program_topic == lesson.get_topic_display()
    assert teaching_note.legacy_completion_note == (
        "Do powtórzenia obserwacja martwego pola przed zmianą pasa."
    )
    assert teaching_note.created_by == manager


def test_lesson_official_entry_can_be_locked_once():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-docs-lock-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/complete/",
        {},
        format="json",
    )
    assert response.status_code == 200

    official_entry = LessonOfficialEntry.objects.get(lesson=lesson)
    assert official_entry.lock(locked_by=manager) is True
    official_entry.refresh_from_db()
    assert official_entry.status == LessonOfficialEntryStatus.LOCKED
    assert official_entry.locked_by == manager
    assert official_entry.locked_at is not None
    assert official_entry.lock(locked_by=manager) is False
