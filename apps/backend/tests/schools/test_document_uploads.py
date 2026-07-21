from datetime import date

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseDocument,
    CourseDocumentAttachment,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
    SchoolStaffMembership,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db


def create_document_fixture():
    student = create_user(
        "document-upload-student@example.com",
        first_name="Jan",
        last_name="Kursant",
    )
    manager = create_user("document-upload-manager@example.com")
    school = create_school("OSK Dokumenty Upload")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    document = CourseDocument.objects.create(
        enrollment=enrollment,
        type=CourseDocumentType.MEDICAL_CERTIFICATE,
        status=CourseDocumentStatus.MISSING,
    )
    return student, manager, school, enrollment, document


def test_student_can_upload_own_course_document(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    student, _manager, _school, enrollment, document = create_document_fixture()
    client = APIClient()
    client.force_authenticate(user=student)

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/documents/{document.uuid}/upload/",
        {
            "file": SimpleUploadedFile(
                "orzeczenie.pdf",
                b"%PDF-1.4 test",
                content_type="application/pdf",
            ),
            "note": "Dosyłam orzeczenie lekarskie.",
        },
        format="multipart",
    )

    assert response.status_code == 201
    assert response.data["status"] == CourseDocumentStatus.PENDING
    assert response.data["latestAttachment"]["originalFilename"] == "orzeczenie.pdf"
    document.refresh_from_db()
    assert document.status == CourseDocumentStatus.PENDING
    assert document.note == "Dosyłam orzeczenie lekarskie."
    attachment = CourseDocumentAttachment.objects.get(document=document)
    assert attachment.uploaded_by == student
    assert attachment.size > 0


def test_staff_can_upload_course_document_for_student(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    _student, manager, school, _enrollment, document = create_document_fixture()
    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/documents/{document.uuid}/upload/",
        {
            "file": SimpleUploadedFile(
                "zgoda.png",
                b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR fake png body",
                content_type="image/png",
            )
        },
        format="multipart",
    )

    assert response.status_code == 201
    assert response.data["status"] == CourseDocumentStatus.PENDING
    assert response.data["latestAttachment"]["uploadedByName"]
    assert CourseDocumentAttachment.objects.filter(document=document).count() == 1


def test_document_upload_rejects_unsupported_file_type(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    student, _manager, _school, enrollment, document = create_document_fixture()
    client = APIClient()
    client.force_authenticate(user=student)

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/documents/{document.uuid}/upload/",
        {
            "file": SimpleUploadedFile(
                "payload.exe",
                b"not allowed",
                content_type="application/octet-stream",
            )
        },
        format="multipart",
    )

    assert response.status_code == 400
    assert CourseDocumentAttachment.objects.filter(document=document).count() == 0


def test_document_upload_rejects_file_with_missing_content_type(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    student, _manager, _school, enrollment, document = create_document_fixture()
    client = APIClient()
    client.force_authenticate(user=student)

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/documents/{document.uuid}/upload/",
        {
            "file": SimpleUploadedFile(
                "orzeczenie.pdf",
                b"%PDF-1.4 test",
                content_type="",
            ),
        },
        format="multipart",
    )

    assert response.status_code == 400
    assert CourseDocumentAttachment.objects.filter(document=document).count() == 0
