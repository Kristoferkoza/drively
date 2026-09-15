from datetime import date

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile

from apps.schools.models import (
    Branch,
    CourseDocument,
    CourseDocumentAttachment,
    CourseDocumentStatus,
    CourseDocumentType,
)
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS, OFFICE_WORK_PERMISSIONS
from apps.schools.serializers.documents.write import MAX_DOCUMENT_UPLOAD_SIZE
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


def create_document_fixture():
    student = create_user(
        "document-upload-student@example.com",
        first_name="Jan",
        last_name="Kursant",
    )
    manager = create_user("document-upload-manager@example.com")
    school = create_school("OSK Dokumenty Upload")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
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
    client = authenticated_client(student)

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
    client = authenticated_client(manager)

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
    client = authenticated_client(student)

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
    client = authenticated_client(student)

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


@pytest.mark.parametrize("panel", ["student", "office"])
def test_a_scan_above_the_limit_is_refused_before_the_body_is_stored(settings, tmp_path, panel):
    """The ceiling is the same in the form, the action, the view and the serializer."""
    settings.MEDIA_ROOT = tmp_path
    student, manager, school, enrollment, document = create_document_fixture()
    oversized = SimpleUploadedFile(
        "orzeczenie.pdf",
        b"%PDF-1.4 " + b"x" * (MAX_DOCUMENT_UPLOAD_SIZE + 1),
        content_type="application/pdf",
    )
    if panel == "student":
        client = authenticated_client(student)
        url = f"/api/v1/schools/my-courses/{enrollment.uuid}/documents/{document.uuid}/upload/"
    else:
        client = authenticated_client(manager)
        url = f"/api/v1/schools/memberships/{school.uuid}/documents/{document.uuid}/upload/"

    response = client.post(url, {"file": oversized}, format="multipart")

    assert response.status_code == 400
    assert "file_too_large" in str(response.data["codes"])
    assert CourseDocumentAttachment.objects.filter(document=document).count() == 0


def _create_branch_scoped_office_fixture(school_name):
    """An office member scoped to one branch, plus one document per branch.

    Mirrors the fixture `test_document_attachment_delete.py` uses for the
    same scope gap on delete (IDENT-02): a school with two branches, an
    office membership restricted to one of them, and one course document per
    branch.
    """
    school = create_school(school_name)
    own_branch = Branch.objects.create(school=school, name="Centrum", city="Warszawa")
    other_branch = Branch.objects.create(school=school, name="Praga", city="Warszawa")
    office_membership = create_membership(
        create_user(f"biuro-oddzial-{school.pk}@example.com"),
        school,
        OFFICE_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    office_membership.branches.set([own_branch])
    own_enrollment = create_enrollment(
        user=create_user(f"wlasny-oddzial-{school.pk}@example.com"),
        school=school,
        branch=own_branch,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    other_enrollment = create_enrollment(
        user=create_user(f"obcy-oddzial-{school.pk}@example.com"),
        school=school,
        branch=other_branch,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    own_document = CourseDocument.objects.create(
        enrollment=own_enrollment,
        type=CourseDocumentType.MEDICAL_CERTIFICATE,
        status=CourseDocumentStatus.MISSING,
    )
    other_document = CourseDocument.objects.create(
        enrollment=other_enrollment,
        type=CourseDocumentType.MEDICAL_CERTIFICATE,
        status=CourseDocumentStatus.MISSING,
    )
    return school, office_membership, own_document, other_document


def test_branch_scoped_office_member_cannot_change_another_branchs_document_status():
    """QA-SEC-007: the PATCH lookup used to resolve access through
    `enrollment__school=membership.school` alone, the same school-wide floor
    the attachment delete lookup had before IDENT-02. An office member scoped
    to one branch could read and change the status of a document belonging to
    a student of another branch of the same school, through the document's
    bare uuid."""
    school, office_membership, own_document, other_document = _create_branch_scoped_office_fixture(
        "OSK Dokumenty Oddzialy Status"
    )
    client = authenticated_client(office_membership.user)

    refused = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/documents/{other_document.uuid}/",
        {"status": CourseDocumentStatus.ACCEPTED, "note": ""},
        format="json",
    )
    allowed = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/documents/{own_document.uuid}/",
        {"status": CourseDocumentStatus.ACCEPTED, "note": ""},
        format="json",
    )

    assert refused.status_code == 404
    other_document.refresh_from_db()
    assert other_document.status == CourseDocumentStatus.MISSING
    assert allowed.status_code == 200
    own_document.refresh_from_db()
    assert own_document.status == CourseDocumentStatus.ACCEPTED


def test_branch_scoped_office_member_cannot_upload_to_another_branchs_document(settings, tmp_path):
    """QA-SEC-007: same school-wide floor as the status update, this time on
    upload. A branch-scoped office member must not be able to attach a file,
    and read back the resulting student data, for a document belonging to a
    branch outside their scope."""
    settings.MEDIA_ROOT = tmp_path
    school, office_membership, own_document, other_document = _create_branch_scoped_office_fixture(
        "OSK Dokumenty Oddzialy Upload"
    )
    client = authenticated_client(office_membership.user)

    def _upload(document, filename):
        return client.post(
            f"/api/v1/schools/memberships/{school.uuid}/documents/{document.uuid}/upload/",
            {
                "file": SimpleUploadedFile(
                    filename,
                    b"%PDF-1.4 test",
                    content_type="application/pdf",
                )
            },
            format="multipart",
        )

    refused = _upload(other_document, "obcy-oddzial.pdf")
    allowed = _upload(own_document, "wlasny-oddzial.pdf")

    assert refused.status_code == 404
    assert CourseDocumentAttachment.objects.filter(document=other_document).count() == 0
    assert allowed.status_code == 201
    assert CourseDocumentAttachment.objects.filter(document=own_document).count() == 1
