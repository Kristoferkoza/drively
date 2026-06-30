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


def test_manager_can_update_lesson_documentation_draft_fields():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-update-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    _complete_lesson_with_documentation(lesson, manager)

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.patch(
        _documentation_url(school, lesson),
        {
            "officialEntry": {
                "kilometers": "17.5",
                "officialTopic": "Ruch miejski: skrzyżowania równorzędne.",
                "vehicleRegistrationSnapshot": "KR 12345",
                "instructorRecordNumberSnapshot": "INS/1234/WA",
            },
            "teachingNote": {
                "programTopic": "Skrzyżowania i obserwacja lusterek",
                "tasksPerformed": "Zmiana pasa, ronda, skrzyżowania równorzędne.",
                "mistakes": "Zbyt późna sygnalizacja zamiaru skrętu.",
                "instructorInterventions": "Jedna słowna korekta prędkości.",
                "progressRating": 4,
                "nextLessonPlan": "Powtórzyć ronda dwupasmowe.",
                "privateNote": "Kursant dobrze reaguje na krótkie instrukcje.",
            },
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["officialEntry"]["kilometers"] == "17.5"
    assert response.data["officialEntry"]["officialTopic"] == (
        "Ruch miejski: skrzyżowania równorzędne."
    )
    assert response.data["officialEntry"]["vehicleRegistrationSnapshot"] == "KR 12345"
    assert response.data["officialEntry"]["instructorRecordNumberSnapshot"] == "INS/1234/WA"
    assert response.data["teachingNote"]["progressRating"] == 4
    assert response.data["teachingNote"]["privateNote"] == (
        "Kursant dobrze reaguje na krótkie instrukcje."
    )


def test_instructor_can_update_own_lesson_documentation_notes():
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-update-instructor-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    _complete_lesson_with_documentation(lesson, manager)

    client = APIClient()
    client.force_authenticate(user=instructor_user)
    response = client.patch(
        _documentation_url(school, lesson),
        {
            "officialEntry": {
                "kilometers": "9.0",
                "officialTopic": "Plac manewrowy i ruszanie pod górkę.",
            },
            "teachingNote": {
                "tasksPerformed": "Łuk, parkowanie prostopadłe, ruszanie na wzniesieniu.",
                "progressRating": 3,
            },
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["officialEntry"]["kilometers"] == "9.0"
    assert response.data["permissions"]["canEditOfficialEntry"] is True
    assert response.data["teachingNote"]["tasksPerformed"] == (
        "Łuk, parkowanie prostopadłe, ruszanie na wzniesieniu."
    )


def test_office_staff_cannot_update_teaching_note_without_permission():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-update-office-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    _complete_lesson_with_documentation(lesson, manager)

    office_user = create_user("lesson-doc-api-update-office@example.com")
    SchoolStaffMembership.objects.create(
        user=office_user,
        school=school,
        position="Biuro",
        permissions={
            **EMPTY_WORK_PERMISSIONS,
            "canViewLessonDocumentation": True,
            "canEditLessonDocumentation": True,
        },
    )

    client = APIClient()
    client.force_authenticate(user=office_user)
    response = client.patch(
        _documentation_url(school, lesson),
        {"teachingNote": {"privateNote": "Nie powinno się zapisać."}},
        format="json",
    )

    assert response.status_code == 403


def test_signed_official_entry_cannot_be_updated():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-update-signed-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    official_entry, _teaching_note = _complete_lesson_with_documentation(lesson, manager)
    official_entry.instructor_signed_at = lesson.ends_at
    official_entry.save(update_fields=["instructor_signed_at", "updated_at"])

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.patch(
        _documentation_url(school, lesson),
        {"officialEntry": {"kilometers": "12.0"}},
        format="json",
    )

    assert response.status_code == 400
    assert "Podpisanego" in str(response.data)


def test_locked_official_entry_cannot_be_updated():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-update-locked-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    official_entry, _teaching_note = _complete_lesson_with_documentation(lesson, manager)
    official_entry.lock(locked_by=manager)

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.patch(
        _documentation_url(school, lesson),
        {"officialEntry": {"officialTopic": "Zmiana po blokadzie"}},
        format="json",
    )

    assert response.status_code == 400
    assert "zablokowanego" in str(response.data)


def test_official_entry_update_validates_end_after_start():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-update-validation-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    _complete_lesson_with_documentation(lesson, manager)

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.patch(
        _documentation_url(school, lesson),
        {
            "officialEntry": {
                "startedAt": lesson.ends_at.isoformat(),
                "endedAt": lesson.starts_at.isoformat(),
            }
        },
        format="json",
    )

    assert response.status_code == 400
    assert "endedAt" in response.data["officialEntry"]


def _instructor_signature_url(school, lesson):
    return (
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}"
        "/documentation/sign/instructor/"
    )


def _student_signature_url(school, lesson):
    return (
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}"
        "/documentation/sign/student/"
    )


def _lock_documentation_url(school, lesson):
    return (
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}"
        "/documentation/lock/"
    )


def _prepare_signable_lesson_documentation(lesson, instructor):
    instructor.instructor_record_number = "INS/1234/WA"
    instructor.save(update_fields=["instructor_record_number", "updated_at"])
    lesson.vehicle.registration_number = "KR 12345"
    lesson.vehicle.save(update_fields=["registration_number"])


def test_instructor_can_sign_student_confirm_and_lock_own_official_entry():
    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    _prepare_signable_lesson_documentation(lesson, instructor)
    _complete_lesson_with_documentation(lesson, instructor_user)

    client = APIClient()
    client.force_authenticate(user=instructor_user)

    instructor_response = client.post(
        _instructor_signature_url(school, lesson),
        {"signatureMethod": "session_confirmation"},
        format="json",
    )

    assert instructor_response.status_code == 200
    assert instructor_response.data["officialEntry"]["instructorSignedAt"] is not None
    assert instructor_response.data["officialEntry"]["instructorSignatureMethod"] == (
        "SESSION_CONFIRMATION"
    )
    assert instructor_response.data["officialEntry"]["studentSignedAt"] is None
    assert instructor_response.data["officialEntry"]["status"] == "completed"

    student_response = client.post(
        _student_signature_url(school, lesson),
        {"signatureMethod": "paper"},
        format="json",
    )

    assert student_response.status_code == 200
    assert student_response.data["officialEntry"]["studentSignedAt"] is not None
    assert student_response.data["officialEntry"]["studentSignatureMethod"] == "PAPER"
    assert student_response.data["officialEntry"]["status"] == "signed"

    lock_response = client.post(_lock_documentation_url(school, lesson), {}, format="json")

    assert lock_response.status_code == 200
    assert lock_response.data["officialEntry"]["status"] == "locked"
    assert lock_response.data["officialEntry"]["lockedAt"] is not None
    assert lock_response.data["officialEntry"]["lockedByName"] == "Adam Instruktor"


def test_official_entry_with_missing_formal_data_cannot_be_signed():
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    _complete_lesson_with_documentation(lesson, instructor_user)

    client = APIClient()
    client.force_authenticate(user=instructor_user)
    response = client.post(
        _instructor_signature_url(school, lesson),
        {"signatureMethod": "session_confirmation"},
        format="json",
    )

    assert response.status_code == 400
    assert "officialEntry" in response.data
    assert "vehicleRegistrationSnapshot" in response.data["officialEntry"]
    assert "instructorRecordNumberSnapshot" in response.data["officialEntry"]


def test_office_staff_cannot_sign_lesson_documentation_without_sign_permission():
    _student, _instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    _prepare_signable_lesson_documentation(lesson, instructor)
    manager = create_user("lesson-doc-api-sign-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    _complete_lesson_with_documentation(lesson, manager)

    office_user = create_user("lesson-doc-api-sign-office@example.com")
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
    response = client.post(
        _instructor_signature_url(school, lesson),
        {"signatureMethod": "paper"},
        format="json",
    )

    assert response.status_code == 403


def test_official_entry_cannot_be_locked_before_both_signatures():
    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    _prepare_signable_lesson_documentation(lesson, instructor)
    _complete_lesson_with_documentation(lesson, instructor_user)

    client = APIClient()
    client.force_authenticate(user=instructor_user)
    response = client.post(_lock_documentation_url(school, lesson), {}, format="json")

    assert response.status_code == 400
    assert "podpisie instruktora i kursanta" in str(response.data)
