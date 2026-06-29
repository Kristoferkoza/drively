import pytest
from rest_framework.test import APIClient

from apps.schools.models import (
    LessonOfficialEntry,
    LessonTeachingNote,
    LessonTeachingNoteVisibility,
    SchoolStaffMembership,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.schools.services.lesson_documentation import ensure_lesson_completion_documentation
from tests.helpers.schools import create_lesson_fixture, create_user

pytestmark = pytest.mark.django_db


def _complete_lesson_with_documentation(lesson, user):
    lesson.status = "COMPLETED"
    lesson.completion_note = "Martwe pole i obserwacja lusterek do powtórzenia."
    lesson.completed_by = user
    lesson.completed_at = lesson.ends_at
    lesson.save(
        update_fields=[
            "status",
            "completion_note",
            "completed_by",
            "completed_at",
            "updated_at",
        ]
    )
    return ensure_lesson_completion_documentation(lesson=lesson, created_by=user)


def _documentation_url(school, lesson):
    return f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/documentation/"


def test_manager_can_read_lesson_documentation_without_extra_pii():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    _complete_lesson_with_documentation(lesson, manager)

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.get(_documentation_url(school, lesson))

    assert response.status_code == 200
    assert response.data["lesson"]["uuid"] == str(lesson.uuid)
    assert response.data["officialEntry"]["studentNameSnapshot"] == "Lena Kursantka"
    assert response.data["officialEntry"]["categorySnapshot"] == "B"
    assert response.data["teachingNote"]["legacyCompletionNote"] == (
        "Martwe pole i obserwacja lusterek do powtórzenia."
    )
    assert response.data["permissions"]["canViewTeachingNote"] is True
    assert response.data["permissions"]["canExportOfficialEntry"] is True
    assert "studentEmail" not in response.data["lesson"]
    assert "studentPhone" not in response.data["lesson"]


def test_office_staff_can_read_official_entry_without_teaching_note():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-office-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    _complete_lesson_with_documentation(lesson, manager)

    office_user = create_user("lesson-doc-api-office@example.com")
    SchoolStaffMembership.objects.create(
        user=office_user,
        school=school,
        position="Biuro",
        permissions={
            **EMPTY_WORK_PERMISSIONS,
            "canViewLessonDocumentation": True,
        },
    )

    client = APIClient()
    client.force_authenticate(user=office_user)
    response = client.get(_documentation_url(school, lesson))

    assert response.status_code == 200
    assert response.data["officialEntry"]["uuid"] == str(
        LessonOfficialEntry.objects.get(lesson=lesson).uuid
    )
    assert response.data["teachingNote"] is None
    assert response.data["permissions"]["canViewTeachingNote"] is False
    assert response.data["permissions"]["canEditOfficialEntry"] is False


def test_instructor_can_read_own_lesson_documentation_and_teaching_note():
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-instructor-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    _complete_lesson_with_documentation(lesson, manager)
    note = LessonTeachingNote.objects.get(lesson=lesson)
    note.visibility = LessonTeachingNoteVisibility.STAFF_ONLY
    note.private_note = "Kursant mocno się stresuje przy rondach."
    note.save(update_fields=["visibility", "private_note", "updated_at"])

    client = APIClient()
    client.force_authenticate(user=instructor_user)
    response = client.get(_documentation_url(school, lesson))

    assert response.status_code == 200
    assert response.data["teachingNote"]["privateNote"] == (
        "Kursant mocno się stresuje przy rondach."
    )
    assert response.data["permissions"]["canEditTeachingNote"] is True
    assert response.data["permissions"]["canSignOfficialEntry"] is True


def test_instructor_cannot_read_other_instructors_lesson_documentation():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-other-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    _complete_lesson_with_documentation(lesson, manager)

    other_instructor_user = create_user("lesson-doc-api-other-instructor@example.com")
    SchoolStaffMembership.objects.create(
        user=other_instructor_user,
        school=school,
        position="Instruktor",
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )

    client = APIClient()
    client.force_authenticate(user=other_instructor_user)
    response = client.get(_documentation_url(school, lesson))

    assert response.status_code == 403
