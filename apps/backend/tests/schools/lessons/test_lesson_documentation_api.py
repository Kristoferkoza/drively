import hashlib
from datetime import timedelta

import pytest

from apps.schools.models import (
    LessonDocumentationAuditAction,
    LessonDocumentationAuditLog,
    LessonEntryAmendment,
    LessonEntryAmendmentStatus,
    LessonOfficialEntry,
    LessonTeachingNote,
    LessonTeachingNoteVisibility,
    SchoolStaffDataScope,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.schools.services.lesson_documentation import (
    ensure_lesson_completion_documentation,
    get_lesson_entry_amendment_fields,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_lesson_fixture,
    create_membership,
    create_user,
)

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


def _amendments_url(school, lesson):
    return (
        f"/api/v1/schools/memberships/{school.uuid}/lessons/"
        f"{lesson.uuid}/documentation/amendments/"
    )


def _audit_log_url(school, lesson):
    return (
        f"/api/v1/schools/memberships/{school.uuid}/lessons/"
        f"{lesson.uuid}/documentation/audit-log/"
    )


def _export_url(school, lesson):
    return (
        f"/api/v1/schools/memberships/{school.uuid}/lessons/" f"{lesson.uuid}/documentation/export/"
    )


def _amendment_approve_url(school, lesson, amendment):
    return (
        f"/api/v1/schools/memberships/{school.uuid}/lessons/"
        f"{lesson.uuid}/documentation/amendments/{amendment.uuid}/approve/"
    )


def _amendment_reject_url(school, lesson, amendment):
    return (
        f"/api/v1/schools/memberships/{school.uuid}/lessons/"
        f"{lesson.uuid}/documentation/amendments/{amendment.uuid}/reject/"
    )


def test_manager_can_read_lesson_documentation_without_extra_pii():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete_lesson_with_documentation(lesson, manager)

    client = authenticated_client(manager)
    response = client.get(_documentation_url(school, lesson))

    assert response.status_code == 200
    assert response.data["lesson"]["uuid"] == str(lesson.uuid)
    assert response.data["officialEntry"]["studentNameSnapshot"] == "Lena Kursantka"
    assert response.data["officialEntry"]["categorySnapshot"] == "B"
    assert response.data["officialEntry"]["startLocation"] == ""
    assert response.data["teachingNote"]["legacyCompletionNote"] == (
        "Martwe pole i obserwacja lusterek do powtórzenia."
    )
    assert response.data["permissions"]["canViewTeachingNote"] is True
    assert response.data["permissions"]["canExportOfficialEntry"] is True
    assert "studentEmail" not in response.data["lesson"]
    assert "studentPhone" not in response.data["lesson"]


def test_lesson_documentation_reflects_lesson_start_location():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    lesson.start_location = "WORD Warszawa Bemowo"
    lesson.save(update_fields=["start_location"])
    manager = create_user("lesson-doc-api-start-location-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete_lesson_with_documentation(lesson, manager)

    client = authenticated_client(manager)
    response = client.get(_documentation_url(school, lesson))

    assert response.status_code == 200
    assert response.data["officialEntry"]["startLocation"] == "WORD Warszawa Bemowo"


def test_office_staff_can_read_official_entry_without_teaching_note():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-office-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete_lesson_with_documentation(lesson, manager)

    office_user = create_user("lesson-doc-api-office@example.com")
    create_membership(
        office_user,
        school,
        {
            **EMPTY_WORK_PERMISSIONS,
            "canViewLessonDocumentation": True,
        },
    )

    client = authenticated_client(office_user)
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
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete_lesson_with_documentation(lesson, manager)
    note = LessonTeachingNote.objects.get(lesson=lesson)
    note.visibility = LessonTeachingNoteVisibility.STAFF_ONLY
    note.private_note = "Kursant mocno się stresuje przy rondach."
    note.save(update_fields=["visibility", "private_note", "updated_at"])

    client = authenticated_client(instructor_user)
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
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete_lesson_with_documentation(lesson, manager)

    other_instructor_user = create_user("lesson-doc-api-other-instructor@example.com")
    create_membership(
        other_instructor_user,
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )

    client = authenticated_client(other_instructor_user)
    response = client.get(_documentation_url(school, lesson))

    assert response.status_code == 403


def test_manager_can_update_lesson_documentation_draft_fields():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-update-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete_lesson_with_documentation(lesson, manager)

    client = authenticated_client(manager)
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
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete_lesson_with_documentation(lesson, manager)

    client = authenticated_client(instructor_user)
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
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete_lesson_with_documentation(lesson, manager)

    office_user = create_user("lesson-doc-api-update-office@example.com")
    create_membership(
        office_user,
        school,
        {
            **EMPTY_WORK_PERMISSIONS,
            "canViewLessonDocumentation": True,
            "canEditLessonDocumentation": True,
        },
    )

    client = authenticated_client(office_user)
    response = client.patch(
        _documentation_url(school, lesson),
        {"teachingNote": {"privateNote": "Nie powinno się zapisać."}},
        format="json",
    )

    assert response.status_code == 403


def test_signed_official_entry_cannot_be_updated():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-update-signed-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    official_entry, _teaching_note = _complete_lesson_with_documentation(lesson, manager)
    official_entry.instructor_signed_at = lesson.ends_at
    official_entry.save(update_fields=["instructor_signed_at", "updated_at"])

    client = authenticated_client(manager)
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
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    official_entry, _teaching_note = _complete_lesson_with_documentation(lesson, manager)
    official_entry.lock(locked_by=manager)

    client = authenticated_client(manager)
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
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete_lesson_with_documentation(lesson, manager)

    client = authenticated_client(manager)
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
    return f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}" "/documentation/lock/"


def _sign_and_lock(client, school, lesson):
    """Take the entry to `locked`, the state these tests start from; signatures are asserted
    in the signature flow test, and a test that must stay unlocked signs by hand.
    """
    for url, payload in (
        (_instructor_signature_url(school, lesson), {"signatureMethod": "session_confirmation"}),
        (_student_signature_url(school, lesson), {"signatureMethod": "paper"}),
        (_lock_documentation_url(school, lesson), {}),
    ):
        assert client.post(url, payload, format="json").status_code == 200


def _prepare_signable_lesson_documentation(lesson, instructor):
    instructor.instructor_record_number = "INS/1234/WA"
    instructor.save(update_fields=["instructor_record_number", "updated_at"])
    lesson.vehicle.registration_number = "KR 12345"
    lesson.vehicle.save(update_fields=["registration_number"])


def test_instructor_can_sign_student_confirm_and_lock_own_official_entry():
    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    _prepare_signable_lesson_documentation(lesson, instructor)
    _complete_lesson_with_documentation(lesson, instructor_user)

    client = authenticated_client(instructor_user)

    unsigned_response = client.get(_documentation_url(school, lesson))
    assert unsigned_response.data["officialEntry"]["isFrozen"] is False

    instructor_response = client.post(
        _instructor_signature_url(school, lesson),
        {"signatureMethod": "session_confirmation"},
        format="json",
    )

    assert instructor_response.status_code == 200
    # One signature freezes the entry; the web reads this instead of the signature dates.
    assert instructor_response.data["officialEntry"]["isFrozen"] is True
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


def test_manager_cannot_sign_as_instructor_but_records_the_paper_signature_and_locks():
    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    _prepare_signable_lesson_documentation(lesson, instructor)
    _complete_lesson_with_documentation(lesson, instructor_user)
    manager_user = create_user("lesson-doc-api-sign-manager@example.com")
    create_membership(manager_user, school, MANAGER_WORK_PERMISSIONS)
    manager = authenticated_client(manager_user)

    permissions = manager.get(_documentation_url(school, lesson)).data["permissions"]
    assert permissions["canSignOfficialEntry"] is False
    assert permissions["canConfirmStudentSignature"] is True

    refused = manager.post(
        _instructor_signature_url(school, lesson),
        {"signatureMethod": "session_confirmation"},
        format="json",
    )
    assert refused.status_code == 403
    assert LessonOfficialEntry.objects.get(lesson=lesson).instructor_signed_at is None

    signed = authenticated_client(instructor_user).post(
        _instructor_signature_url(school, lesson),
        {"signatureMethod": "session_confirmation"},
        format="json",
    )
    assert signed.status_code == 200
    assert signed.data["permissions"]["canSignOfficialEntry"] is True
    for url, payload in (
        (_student_signature_url(school, lesson), {"signatureMethod": "paper"}),
        (_lock_documentation_url(school, lesson), {}),
    ):
        assert manager.post(url, payload, format="json").status_code == 200
    assert LessonOfficialEntry.objects.get(lesson=lesson).is_locked


def test_official_entry_with_missing_formal_data_cannot_be_signed():
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    lesson.vehicle = None
    lesson.save(update_fields=["vehicle"])
    _complete_lesson_with_documentation(lesson, instructor_user)

    client = authenticated_client(instructor_user)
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
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete_lesson_with_documentation(lesson, manager)

    office_user = create_user("lesson-doc-api-sign-office@example.com")
    create_membership(
        office_user,
        school,
        {
            **EMPTY_WORK_PERMISSIONS,
            "canViewLessonDocumentation": True,
        },
    )

    client = authenticated_client(office_user)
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

    client = authenticated_client(instructor_user)
    response = client.post(_lock_documentation_url(school, lesson), {}, format="json")

    assert response.status_code == 400
    assert "podpisie instruktora i kursanta" in str(response.data)


def test_reading_lesson_documentation_creates_metadata_only_audit_log():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-audit-read-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete_lesson_with_documentation(lesson, manager)

    client = authenticated_client(manager)
    response = client.get(
        _documentation_url(school, lesson),
        HTTP_USER_AGENT="pytest-browser",
        REMOTE_ADDR="127.0.0.1",
    )

    assert response.status_code == 200
    audit_log = LessonDocumentationAuditLog.objects.get(
        lesson=lesson,
        action=LessonDocumentationAuditAction.VIEWED,
    )
    assert audit_log.actor == manager
    assert audit_log.membership.school == school
    assert audit_log.ip_address == "127.0.0.1"
    assert audit_log.user_agent == "pytest-browser"
    assert audit_log.metadata == {
        "teachingNoteVisible": True,
        "officialEntryVisible": True,
    }


def test_lesson_documentation_update_audit_log_stores_changed_fields_not_values():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-audit-update-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete_lesson_with_documentation(lesson, manager)

    client = authenticated_client(manager)
    response = client.patch(
        _documentation_url(school, lesson),
        {
            "officialEntry": {"kilometers": "12.0"},
            "teachingNote": {"privateNote": "Treść poufna, nie zapisujemy jej w audycie."},
        },
        format="json",
    )

    assert response.status_code == 200
    official_audit = LessonDocumentationAuditLog.objects.get(
        lesson=lesson,
        action=LessonDocumentationAuditAction.OFFICIAL_ENTRY_UPDATED,
    )
    note_audit = LessonDocumentationAuditLog.objects.get(
        lesson=lesson,
        action=LessonDocumentationAuditAction.TEACHING_NOTE_UPDATED,
    )
    assert official_audit.metadata == {"fields": ["kilometers"]}
    assert note_audit.metadata == {"fields": ["privateNote"]}
    assert "Treść poufna" not in str(note_audit.metadata)


def test_signature_and_lock_actions_create_audit_log_entries():
    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    _prepare_signable_lesson_documentation(lesson, instructor)
    _complete_lesson_with_documentation(lesson, instructor_user)

    client = authenticated_client(instructor_user)
    _sign_and_lock(client, school, lesson)

    actions = list(
        LessonDocumentationAuditLog.objects.filter(lesson=lesson)
        .order_by("created_at", "id")
        .values_list("action", flat=True)
    )
    assert actions == [
        LessonDocumentationAuditAction.INSTRUCTOR_SIGNED,
        LessonDocumentationAuditAction.STUDENT_SIGNATURE_CONFIRMED,
        LessonDocumentationAuditAction.LOCKED,
    ]


def test_manager_can_list_lesson_documentation_audit_log():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-audit-list-manager@example.com")
    membership = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    official_entry, teaching_note = _complete_lesson_with_documentation(lesson, manager)
    LessonDocumentationAuditLog.objects.create(
        school=school,
        lesson=lesson,
        official_entry=official_entry,
        teaching_note=teaching_note,
        membership=membership,
        actor=manager,
        action=LessonDocumentationAuditAction.OFFICIAL_ENTRY_UPDATED,
        metadata={"fields": ["kilometers"]},
    )

    client = authenticated_client(manager)
    response = client.get(_audit_log_url(school, lesson))

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["action"] == "official_entry_updated"
    assert response.data["items"][0]["actorName"] == manager.email
    assert response.data["items"][0]["metadata"] == {"fields": ["Kilometry"]}


def test_audit_log_shows_labels_of_official_entry_and_teaching_note_fields():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-audit-labels-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete_lesson_with_documentation(lesson, manager)
    client = authenticated_client(manager)
    client.patch(
        _documentation_url(school, lesson),
        {
            "officialEntry": {"kilometers": "12.0", "officialTopic": "Parkowanie"},
            "teachingNote": {"tasksPerformed": "Parkowanie równoległe", "progressRating": 4},
        },
        format="json",
    )

    response = client.get(_audit_log_url(school, lesson))

    fields = {item["action"]: item["metadata"].get("fields") for item in response.data["items"]}
    assert fields["official_entry_updated"] == ["Kilometry", "Temat oficjalny"]
    assert fields["teaching_note_updated"] == ["Ocena postępu", "Wykonane zadania"]


def test_audit_log_labels_the_corrected_field_and_hides_technical_values():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-audit-unknown-manager@example.com")
    membership = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    official_entry, teaching_note = _complete_lesson_with_documentation(lesson, manager)
    metadata_by_field = {
        "officialTopic": {
            "amendmentUuid": "00000000-0000-0000-0000-000000000001",
            "fieldName": "officialTopic",
            "source": "documentation_amendment",
        },
        "retired": {"fieldName": "retiredField", "source": "documentation_amendment"},
        "mixed": {"fields": ["retiredField", "kilometers"]},
        "unknown": {"fields": ["retiredField"]},
        "other": {"format": "print_payload", "containsPrivateNotes": False},
    }
    uuids = {
        name: LessonDocumentationAuditLog.objects.create(
            school=school,
            lesson=lesson,
            official_entry=official_entry,
            teaching_note=teaching_note,
            membership=membership,
            actor=manager,
            action=LessonDocumentationAuditAction.AMENDMENT_REQUESTED,
            metadata=metadata,
        ).uuid
        for name, metadata in metadata_by_field.items()
    }

    response = authenticated_client(manager).get(_audit_log_url(school, lesson))

    shown = {item["uuid"]: item["metadata"] for item in response.data["items"]}
    assert shown[str(uuids["officialTopic"])] == {"fieldName": "Temat oficjalny"}
    assert shown[str(uuids["retired"])] == {}
    assert shown[str(uuids["mixed"])] == {"fields": ["Kilometry"]}
    assert shown[str(uuids["unknown"])] == {}
    assert shown[str(uuids["other"])] == metadata_by_field["other"]


def test_manager_can_export_official_lesson_documentation_payload():
    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    _prepare_signable_lesson_documentation(lesson, instructor)
    official_entry, _teaching_note = _complete_lesson_with_documentation(lesson, instructor_user)
    official_entry.kilometers = "12.0"
    official_entry.instructor_signed_at = lesson.ends_at
    official_entry.instructor_signature_method = "SESSION_CONFIRMATION"
    official_entry.student_signed_at = lesson.ends_at
    official_entry.student_signature_method = "PAPER"
    official_entry.status = "SIGNED"
    official_entry.save(
        update_fields=[
            "kilometers",
            "instructor_signed_at",
            "instructor_signature_method",
            "student_signed_at",
            "student_signature_method",
            "status",
            "updated_at",
        ]
    )
    amendment = LessonEntryAmendment.objects.create(
        official_entry=official_entry,
        school=school,
        lesson=lesson,
        requested_by=instructor_user,
        resolved_by=instructor_user,
        status=LessonEntryAmendmentStatus.APPROVED,
        field_name="kilometers",
        field_label="Kilometry",
        old_value_hash="a" * 64,
        new_value="12.0",
        reason="Korekta demo.",
        resolution_note="Zatwierdzono.",
        resolved_at=lesson.ends_at,
    )
    manager = create_user("lesson-doc-api-export-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)

    client = authenticated_client(manager)
    response = client.get(_export_url(school, lesson))

    assert response.status_code == 200
    assert response.data["exportFormat"] == "print_payload"
    assert response.data["school"]["name"] == school.name
    assert response.data["lesson"]["uuid"] == str(lesson.uuid)
    assert response.data["officialEntry"]["uuid"] == str(official_entry.uuid)
    assert response.data["signatures"]["instructorSignedAt"] is not None
    assert response.data["signatures"]["studentSignatureMethod"] == "PAPER"
    assert response.data["amendments"][0]["uuid"] == str(amendment.uuid)
    assert response.data["auditMetadata"] == {
        "containsTeachingNotes": False,
        "containsPrivateNotes": False,
        "amendmentCount": 1,
        "source": "lesson_documentation_export",
    }
    assert "teachingNote" not in response.data

    audit_log = LessonDocumentationAuditLog.objects.get(
        lesson=lesson,
        action=LessonDocumentationAuditAction.OFFICIAL_ENTRY_EXPORTED,
    )
    assert audit_log.actor == manager
    assert audit_log.metadata == {
        "format": "print_payload",
        "containsTeachingNotes": False,
        "containsPrivateNotes": False,
        "amendmentCount": 1,
    }


def test_office_staff_without_export_permission_cannot_export_documentation():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-export-office-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete_lesson_with_documentation(lesson, manager)

    office_user = create_user("lesson-doc-api-export-office@example.com")
    create_membership(
        office_user,
        school,
        {
            **EMPTY_WORK_PERMISSIONS,
            "canViewLessonDocumentation": True,
        },
    )

    client = authenticated_client(office_user)
    response = client.get(_export_url(school, lesson))

    assert response.status_code == 403


def test_office_staff_with_export_permission_can_export_official_entry_only():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-export-permission-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete_lesson_with_documentation(lesson, manager)

    office_user = create_user("lesson-doc-api-export-permission-office@example.com")
    create_membership(
        office_user,
        school,
        {
            **EMPTY_WORK_PERMISSIONS,
            "canViewLessonDocumentation": True,
            "canEditLessonDocumentation": True,
        },
        data_scope=SchoolStaffDataScope.SCHOOL,
    )

    client = authenticated_client(office_user)
    response = client.get(_export_url(school, lesson))

    assert response.status_code == 200
    assert response.data["officialEntry"]["studentNameSnapshot"] == "Lena Kursantka"
    assert "teachingNote" not in response.data
    assert response.data["auditMetadata"]["containsPrivateNotes"] is False


def test_office_staff_without_audit_permission_cannot_list_audit_log():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-audit-office-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete_lesson_with_documentation(lesson, manager)

    office_user = create_user("lesson-doc-api-audit-office@example.com")
    create_membership(
        office_user,
        school,
        {
            **EMPTY_WORK_PERMISSIONS,
            "canViewLessonDocumentation": True,
        },
    )

    client = authenticated_client(office_user)
    response = client.get(_audit_log_url(school, lesson))

    assert response.status_code == 403


def test_manager_can_request_amendment_for_locked_official_entry():
    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    _prepare_signable_lesson_documentation(lesson, instructor)
    _complete_lesson_with_documentation(lesson, instructor_user)

    client = authenticated_client(instructor_user)
    _sign_and_lock(client, school, lesson)

    manager = create_user("lesson-doc-api-amendment-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    client = authenticated_client(manager)
    response = client.post(
        _amendments_url(school, lesson),
        {
            "fieldName": "kilometers",
            "newValue": "18.5",
            "reason": "Korekta po sprawdzeniu stanu licznika w pojeździe.",
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["status"] == "pending"
    assert response.data["fieldName"] == "kilometers"
    assert response.data["fieldLabel"] == "Kilometry"
    assert response.data["newValue"] == "18.5"
    assert len(response.data["oldValueHash"]) == 64

    amendment = LessonEntryAmendment.objects.get(lesson=lesson, field_name="kilometers")
    assert amendment.status == LessonEntryAmendmentStatus.PENDING
    assert amendment.requested_by == manager

    audit_log = LessonDocumentationAuditLog.objects.get(
        lesson=lesson,
        action=LessonDocumentationAuditAction.AMENDMENT_REQUESTED,
    )
    assert audit_log.metadata == {
        "amendmentUuid": str(amendment.uuid),
        "fieldName": "kilometers",
        "source": "documentation_amendment",
    }
    assert "18.5" not in str(audit_log.metadata)


def test_amendment_cannot_be_requested_for_unfrozen_official_entry():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-amendment-draft-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete_lesson_with_documentation(lesson, manager)

    client = authenticated_client(manager)
    response = client.post(
        _amendments_url(school, lesson),
        {
            "fieldName": "officialTopic",
            "newValue": "Ruch miejski: korekta tematu.",
            "reason": "Wpis nie został jeszcze podpisany, więc powinien być edytowany zwyczajnie.",
        },
        format="json",
    )

    assert response.status_code == 400
    assert "entry_not_locked" in str(response.data["codes"])


@pytest.mark.parametrize(
    ("field_name", "new_value"),
    [
        ("durationMinutes", "601"),
        ("practiceUnits", "0.1"),
        ("kilometers", "1001"),
        ("lessonDate", "1899-12-31"),
    ],
)
def test_amendment_request_refuses_a_value_the_direct_edit_refuses(field_name, new_value):
    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    _prepare_signable_lesson_documentation(lesson, instructor)
    official_entry, _teaching_note = _complete_lesson_with_documentation(lesson, instructor_user)
    official_entry.instructor_signed_at = lesson.ends_at
    official_entry.student_signed_at = lesson.ends_at
    official_entry.status = "SIGNED"
    official_entry.save(
        update_fields=["instructor_signed_at", "student_signed_at", "status", "updated_at"]
    )
    manager = create_user(f"lesson-doc-api-amendment-request-range-{field_name}@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)

    response = authenticated_client(manager).post(
        _amendments_url(school, lesson),
        {"fieldName": field_name, "newValue": new_value, "reason": "Korekta spoza zakresu."},
        format="json",
    )

    assert response.status_code == 400
    assert "newValue" in response.data
    assert not LessonEntryAmendment.objects.filter(lesson=lesson).exists()


def test_office_staff_without_correction_permission_cannot_request_amendment():
    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    _prepare_signable_lesson_documentation(lesson, instructor)
    _complete_lesson_with_documentation(lesson, instructor_user)

    client = authenticated_client(instructor_user)
    # Signed, deliberately not locked: this test is about the permission, and a
    # locked entry would refuse the amendment for a different reason.
    assert (
        client.post(
            _instructor_signature_url(school, lesson),
            {"signatureMethod": "session_confirmation"},
            format="json",
        ).status_code
        == 200
    )
    assert (
        client.post(
            _student_signature_url(school, lesson),
            {"signatureMethod": "paper"},
            format="json",
        ).status_code
        == 200
    )

    office_user = create_user("lesson-doc-api-amendment-office@example.com")
    create_membership(
        office_user,
        school,
        {
            **EMPTY_WORK_PERMISSIONS,
            "canViewLessonDocumentation": True,
        },
    )

    client = authenticated_client(office_user)
    response = client.post(
        _amendments_url(school, lesson),
        {
            "fieldName": "officialTopic",
            "newValue": "Nowy temat",
            "reason": "Brak uprawnienia do korekt.",
        },
        format="json",
    )

    assert response.status_code == 403


def test_manager_can_list_lesson_entry_amendments():
    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    _prepare_signable_lesson_documentation(lesson, instructor)
    official_entry, _teaching_note = _complete_lesson_with_documentation(lesson, instructor_user)
    official_entry.instructor_signed_at = lesson.ends_at
    official_entry.student_signed_at = lesson.ends_at
    official_entry.status = "SIGNED"
    official_entry.save(
        update_fields=[
            "instructor_signed_at",
            "student_signed_at",
            "status",
            "updated_at",
        ]
    )
    manager = create_user("lesson-doc-api-amendment-list-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    LessonEntryAmendment.objects.create(
        official_entry=official_entry,
        school=school,
        lesson=lesson,
        requested_by=manager,
        field_name="officialTopic",
        field_label="Temat oficjalny",
        old_value_hash="a" * 64,
        new_value="Zmieniony temat",
        reason="Literówka w temacie.",
    )

    client = authenticated_client(manager)
    response = client.get(_amendments_url(school, lesson))

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["fieldName"] == "officialTopic"
    assert response.data["items"][0]["oldValueHash"] == "a" * 64

    # The correctable fields ride along with the list, so a client keeps no copy of
    # LESSON_ENTRY_AMENDMENT_FIELDS that could offer a field the POST refuses.
    assert response.data["fields"] == {
        field_name: label
        for field_name, (_model_field, label) in (get_lesson_entry_amendment_fields().items())
    }
    assert response.data["fields"]["officialTopic"] == "Temat oficjalny"


def test_manager_can_approve_lesson_entry_amendment():
    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    _prepare_signable_lesson_documentation(lesson, instructor)
    official_entry, _teaching_note = _complete_lesson_with_documentation(lesson, instructor_user)
    official_entry.kilometers = "12.0"
    official_entry.instructor_signed_at = lesson.ends_at
    official_entry.student_signed_at = lesson.ends_at
    official_entry.status = "SIGNED"
    official_entry.save(
        update_fields=[
            "kilometers",
            "instructor_signed_at",
            "student_signed_at",
            "status",
            "updated_at",
        ]
    )
    manager = create_user("lesson-doc-api-amendment-approve-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    amendment = LessonEntryAmendment.objects.create(
        official_entry=official_entry,
        school=school,
        lesson=lesson,
        requested_by=manager,
        field_name="kilometers",
        field_label="Kilometry",
        old_value_hash="",
        new_value="18.5",
        reason="Korekta po sprawdzeniu licznika.",
    )
    amendment.old_value_hash = hashlib.sha256(
        str(official_entry.kilometers).encode("utf-8")
    ).hexdigest()
    amendment.save(update_fields=["old_value_hash", "updated_at"])

    client = authenticated_client(manager)
    response = client.post(
        _amendment_approve_url(school, lesson, amendment),
        {"resolutionNote": "Zatwierdzono po weryfikacji dokumentów pojazdu."},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["status"] == "approved"
    assert response.data["resolutionNote"] == "Zatwierdzono po weryfikacji dokumentów pojazdu."
    official_entry.refresh_from_db()
    assert str(official_entry.kilometers) == "18.5"
    amendment.refresh_from_db()
    assert amendment.status == LessonEntryAmendmentStatus.APPROVED
    assert amendment.resolved_by == manager
    assert amendment.resolved_at is not None

    audit_log = LessonDocumentationAuditLog.objects.get(
        lesson=lesson,
        action=LessonDocumentationAuditAction.AMENDMENT_APPROVED,
    )
    assert audit_log.metadata == {
        "amendmentUuid": str(amendment.uuid),
        "fieldName": "kilometers",
        "source": "documentation_amendment",
    }
    assert "18.5" not in str(audit_log.metadata)


@pytest.mark.parametrize(
    ("field_name", "model_field", "new_value"),
    [
        ("durationMinutes", "duration_minutes", "601"),
        ("practiceUnits", "practice_units", "0.1"),
        ("kilometers", "kilometers", "1001"),
    ],
)
def test_approval_refuses_a_stored_value_outside_the_entry_range(
    field_name, model_field, new_value
):
    """The value parser only converts the type, so the entry's own validators
    have to refuse a correction stored before the request side checked it."""
    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    _prepare_signable_lesson_documentation(lesson, instructor)
    official_entry, _teaching_note = _complete_lesson_with_documentation(lesson, instructor_user)
    official_entry.refresh_from_db()
    value_before = getattr(official_entry, model_field)
    manager = create_user(f"lesson-doc-api-amendment-range-{model_field}@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    amendment = LessonEntryAmendment.objects.create(
        official_entry=official_entry,
        school=school,
        lesson=lesson,
        requested_by=manager,
        field_name=field_name,
        field_label=field_name,
        old_value_hash=hashlib.sha256(
            ("" if value_before is None else str(value_before)).encode("utf-8")
        ).hexdigest(),
        new_value=new_value,
        reason="Korekta spoza zakresu.",
    )

    response = authenticated_client(manager).post(
        _amendment_approve_url(school, lesson, amendment), {}, format="json"
    )

    assert response.status_code == 400
    assert model_field in response.data
    official_entry.refresh_from_db()
    assert getattr(official_entry, model_field) == value_before
    amendment.refresh_from_db()
    assert amendment.status == LessonEntryAmendmentStatus.PENDING


def test_manager_can_reject_lesson_entry_amendment_without_changing_entry():
    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    _prepare_signable_lesson_documentation(lesson, instructor)
    official_entry, _teaching_note = _complete_lesson_with_documentation(lesson, instructor_user)
    official_entry.official_topic = "Ruch miejski"
    official_entry.instructor_signed_at = lesson.ends_at
    official_entry.student_signed_at = lesson.ends_at
    official_entry.status = "SIGNED"
    official_entry.save(
        update_fields=[
            "official_topic",
            "instructor_signed_at",
            "student_signed_at",
            "status",
            "updated_at",
        ]
    )
    manager = create_user("lesson-doc-api-amendment-reject-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    amendment = LessonEntryAmendment.objects.create(
        official_entry=official_entry,
        school=school,
        lesson=lesson,
        requested_by=manager,
        field_name="officialTopic",
        field_label="Temat oficjalny",
        old_value_hash="a" * 64,
        new_value="Inny temat",
        reason="Nieprecyzyjny opis tematu.",
    )

    client = authenticated_client(manager)
    response = client.post(
        _amendment_reject_url(school, lesson, amendment),
        {"resolutionNote": "Temat w oryginalnym wpisie jest zgodny z kartą jazd."},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["status"] == "rejected"
    official_entry.refresh_from_db()
    assert official_entry.official_topic == "Ruch miejski"
    amendment.refresh_from_db()
    assert amendment.status == LessonEntryAmendmentStatus.REJECTED
    assert amendment.resolved_by == manager

    audit_log = LessonDocumentationAuditLog.objects.get(
        lesson=lesson,
        action=LessonDocumentationAuditAction.AMENDMENT_REJECTED,
    )
    assert audit_log.metadata["fieldName"] == "officialTopic"
    assert "Inny temat" not in str(audit_log.metadata)


def test_approved_amendment_cannot_be_resolved_again():
    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    _prepare_signable_lesson_documentation(lesson, instructor)
    official_entry, _teaching_note = _complete_lesson_with_documentation(lesson, instructor_user)
    manager = create_user("lesson-doc-api-amendment-repeat-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    amendment = LessonEntryAmendment.objects.create(
        official_entry=official_entry,
        school=school,
        lesson=lesson,
        requested_by=manager,
        resolved_by=manager,
        status=LessonEntryAmendmentStatus.APPROVED,
        field_name="officialTopic",
        field_label="Temat oficjalny",
        old_value_hash="a" * 64,
        new_value="Inny temat",
        reason="Literówka.",
    )

    client = authenticated_client(manager)
    response = client.post(
        _amendment_reject_url(school, lesson, amendment),
        {},
        format="json",
    )

    assert response.status_code == 400
    assert "amendment_already_resolved" in str(response.data["codes"])


def test_amendment_approval_detects_stale_official_entry_value():
    _student, instructor_user, school, _enrollment, instructor, lesson = create_lesson_fixture()
    _prepare_signable_lesson_documentation(lesson, instructor)
    official_entry, _teaching_note = _complete_lesson_with_documentation(lesson, instructor_user)
    official_entry.kilometers = "12.0"
    official_entry.instructor_signed_at = lesson.ends_at
    official_entry.student_signed_at = lesson.ends_at
    official_entry.status = "SIGNED"
    official_entry.save(
        update_fields=[
            "kilometers",
            "instructor_signed_at",
            "student_signed_at",
            "status",
            "updated_at",
        ]
    )
    manager = create_user("lesson-doc-api-amendment-stale-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    amendment = LessonEntryAmendment.objects.create(
        official_entry=official_entry,
        school=school,
        lesson=lesson,
        requested_by=manager,
        field_name="kilometers",
        field_label="Kilometry",
        old_value_hash="0" * 64,
        new_value="18.5",
        reason="Korekta po sprawdzeniu licznika.",
    )

    client = authenticated_client(manager)
    response = client.post(
        _amendment_approve_url(school, lesson, amendment),
        {},
        format="json",
    )

    assert response.status_code == 400
    assert "value_changed_since_request" in str(response.data["codes"])
    amendment.refresh_from_db()
    assert amendment.status == LessonEntryAmendmentStatus.PENDING


def _documented_lesson(slug, *, starts_at=None):
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture(
        starts_at=starts_at
    )
    manager = create_user(f"lesson-doc-{slug}@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    return school, lesson, manager


def test_a_lesson_date_other_than_the_start_day_is_refused():
    from datetime import timedelta

    school, lesson, manager = _documented_lesson("date-mismatch")
    entry, _ = _complete_lesson_with_documentation(lesson, manager)
    stored_date = entry.lesson_date

    response = authenticated_client(manager).patch(
        _documentation_url(school, lesson),
        {"officialEntry": {"lessonDate": (stored_date + timedelta(days=1)).isoformat()}},
        format="json",
    )

    assert response.status_code == 400
    assert "lesson_date_mismatch" in str(response.data)
    entry.refresh_from_db()
    assert entry.lesson_date == stored_date


def test_a_start_moved_to_another_day_without_its_date_is_refused():
    from datetime import timedelta

    school, lesson, manager = _documented_lesson("start-moved")
    entry, _ = _complete_lesson_with_documentation(lesson, manager)

    response = authenticated_client(manager).patch(
        _documentation_url(school, lesson),
        {
            "officialEntry": {
                "startedAt": (entry.started_at + timedelta(days=1)).isoformat(),
                "endedAt": (entry.ended_at + timedelta(days=1)).isoformat(),
            }
        },
        format="json",
    )

    assert response.status_code == 400
    assert "Data lekcji musi odpowiadać dniu rozpoczęcia jazdy." in str(response.data)


def test_a_drive_across_the_repeated_october_hour_documents_its_real_length():
    from datetime import date, datetime

    # 02:15 summer time to 03:15 winter time: two hours on the road, one on the clock.
    starts_at = datetime.fromisoformat("2026-10-25T02:15:00+02:00")
    ends_at = datetime.fromisoformat("2026-10-25T03:15:00+01:00")
    school, lesson, manager = _documented_lesson("fall-back", starts_at=starts_at)
    lesson.ends_at = ends_at
    lesson.save(update_fields=["ends_at", "updated_at"])

    entry, _ = _complete_lesson_with_documentation(lesson, manager)
    edited = authenticated_client(manager).patch(
        _documentation_url(school, lesson),
        {"officialEntry": {"startedAt": starts_at.isoformat(), "endedAt": ends_at.isoformat()}},
        format="json",
    )

    assert entry.lesson_date == date(2026, 10, 25)
    assert entry.duration_minutes == 120
    assert edited.status_code == 200
    assert edited.data["officialEntry"]["lessonDate"] == "2026-10-25"
    assert edited.data["officialEntry"]["durationMinutes"] == 120


@pytest.mark.parametrize(
    ("permissions", "may_open_history"),
    [
        ({"canViewLessonDocumentation": True}, False),
        ({"canViewLessonDocumentation": True, "canEditLessonDocumentation": True}, True),
    ],
    ids=["view-only", "edit"],
)
def test_the_documentation_payload_says_who_may_open_the_history(permissions, may_open_history):
    """The dialog names its link from this flag, so it must match what the history answers."""
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-audit-flag-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    _complete_lesson_with_documentation(lesson, manager)
    office_user = create_user("lesson-doc-api-audit-flag-office@example.com")
    create_membership(
        office_user,
        school,
        {**EMPTY_WORK_PERMISSIONS, **permissions},
        data_scope=SchoolStaffDataScope.SCHOOL,
    )

    managed = authenticated_client(manager).get(_documentation_url(school, lesson))
    office = authenticated_client(office_user).get(_documentation_url(school, lesson))
    office_history = authenticated_client(office_user).get(_audit_log_url(school, lesson))

    assert managed.data["permissions"]["canViewAuditLog"] is True
    assert office.data["permissions"]["canViewAuditLog"] is may_open_history
    assert (office_history.status_code == 200) is may_open_history


def _audit_entries(school, lesson, membership, actions):
    """Log ``actions`` oldest first, a minute apart, so the history's order is the list's."""

    start = lesson.ends_at
    for minute, (actor, action) in enumerate(actions):
        log = LessonDocumentationAuditLog.objects.create(
            school=school,
            lesson=lesson,
            membership=membership,
            actor=actor,
            action=action,
        )
        LessonDocumentationAuditLog.objects.filter(pk=log.pk).update(
            created_at=start + timedelta(minutes=minute)
        )


def test_audit_log_collapses_consecutive_views_by_one_actor():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-audit-collapse-manager@example.com")
    membership = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    viewed = LessonDocumentationAuditAction.VIEWED
    updated = LessonDocumentationAuditAction.OFFICIAL_ENTRY_UPDATED
    _audit_entries(
        school,
        lesson,
        membership,
        [(manager, viewed)] * 3 + [(manager, updated)] + [(manager, viewed)] * 2,
    )

    response = authenticated_client(manager).get(_audit_log_url(school, lesson))

    assert response.status_code == 200
    assert response.data["totalCount"] == 3
    labels = [item["actionLabel"] for item in response.data["items"]]
    assert labels == [
        "Wyświetlono dokumentację 2 razy",
        "Zaktualizowano wpis oficjalny",
        "Wyświetlono dokumentację 3 razy",
    ]
    newest = LessonDocumentationAuditLog.objects.filter(lesson=lesson).latest("created_at")
    assert response.data["items"][0]["uuid"] == str(newest.uuid)
    assert LessonDocumentationAuditLog.objects.filter(lesson=lesson).count() == 6


def test_audit_log_keeps_views_by_different_actors_apart():
    _student, instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-audit-apart-manager@example.com")
    membership = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    viewed = LessonDocumentationAuditAction.VIEWED
    _audit_entries(
        school,
        lesson,
        membership,
        [(manager, viewed), (instructor_user, viewed), (manager, viewed)],
    )

    response = authenticated_client(manager).get(_audit_log_url(school, lesson))

    assert response.data["totalCount"] == 3
    assert {item["actionLabel"] for item in response.data["items"]} == {"Wyświetlono dokumentację"}


def test_audit_log_pages_the_collapsed_list():
    _student, _instructor_user, school, _enrollment, _instructor, lesson = create_lesson_fixture()
    manager = create_user("lesson-doc-api-audit-page-manager@example.com")
    membership = create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    viewed = LessonDocumentationAuditAction.VIEWED
    updated = LessonDocumentationAuditAction.OFFICIAL_ENTRY_UPDATED
    _audit_entries(school, lesson, membership, [(manager, updated)] + [(manager, viewed)] * 4)

    response = authenticated_client(manager).get(
        _audit_log_url(school, lesson), {"limit": 1, "offset": 1}
    )

    assert response.data["totalCount"] == 2
    assert [item["actionLabel"] for item in response.data["items"]] == [
        "Zaktualizowano wpis oficjalny"
    ]
