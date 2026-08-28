"""QA-WEB-030: a scan uploaded to the wrong student's document had no way out
of the product except the 24-month retention sweep.

`SchoolCourseDocumentAttachmentDetailView.delete` is the fix: the same office
role that can upload a file can also remove one it put on the wrong document.
"""

from datetime import date

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient

from apps.schools.models import (
    Branch,
    CourseDocument,
    CourseDocumentAttachment,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
)
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import OFFICE_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user
from tests.schools.test_document_uploads import create_document_fixture

pytestmark = pytest.mark.django_db

_PDF = b"%PDF-1.4 scan"


def _url(school, document, attachment):
    return (
        f"/api/v1/schools/memberships/{school.slug}/documents/{document.uuid}"
        f"/attachments/{attachment.uuid}/"
    )


def _attach(document, uploaded_by, *, filename="orzeczenie.pdf"):
    return CourseDocumentAttachment.objects.create(
        document=document,
        uploaded_by=uploaded_by,
        file=SimpleUploadedFile(filename, _PDF, content_type="application/pdf"),
        original_filename=filename,
        content_type="application/pdf",
        size=len(_PDF),
    )


def test_staff_with_manage_permission_deletes_a_misfiled_attachment(settings, tmp_path):
    settings.PRIVATE_MEDIA_ROOT = tmp_path
    _student, manager, school, _enrollment, document = create_document_fixture()
    attachment = _attach(document, manager)
    client = authenticated_client(manager)

    response = client.delete(_url(school, document, attachment))

    assert response.status_code == 200
    assert not CourseDocumentAttachment.objects.filter(pk=attachment.pk).exists()
    assert response.data["latestAttachment"] is None
    assert response.data["attachments"] == []


def test_deleting_removes_the_stored_file_from_disk(
    settings, tmp_path, django_capture_on_commit_callbacks
):
    settings.PRIVATE_MEDIA_ROOT = tmp_path
    _student, manager, school, _enrollment, document = create_document_fixture()
    attachment = _attach(document, manager)
    storage, name = attachment.file.storage, attachment.file.name
    assert storage.exists(name)
    client = authenticated_client(manager)

    with django_capture_on_commit_callbacks(execute=True):
        response = client.delete(_url(school, document, attachment))

    assert response.status_code == 200
    assert not storage.exists(name)


def test_deleting_one_attachment_keeps_the_others(settings, tmp_path):
    settings.PRIVATE_MEDIA_ROOT = tmp_path
    _student, manager, school, _enrollment, document = create_document_fixture()
    wrong_attachment = _attach(document, manager, filename="cudzy-skan.pdf")
    correct_attachment = _attach(document, manager, filename="wlasciwy-skan.pdf")
    client = authenticated_client(manager)

    response = client.delete(_url(school, document, wrong_attachment))

    assert response.status_code == 200
    assert not CourseDocumentAttachment.objects.filter(pk=wrong_attachment.pk).exists()
    assert CourseDocumentAttachment.objects.filter(pk=correct_attachment.pk).exists()
    assert response.data["latestAttachment"]["uuid"] == str(correct_attachment.uuid)


def test_deleting_the_only_attachment_does_not_reset_a_reviewed_status(settings, tmp_path):
    """Status is a call the office makes on its own (e.g. a paper document
    handed in with nothing ever uploaded), independent of which files are
    attached, so removing a misfiled scan is not a verdict on the document."""
    settings.PRIVATE_MEDIA_ROOT = tmp_path
    _student, manager, school, _enrollment, document = create_document_fixture()
    attachment = _attach(document, manager)
    document.status = CourseDocumentStatus.ACCEPTED
    document.document_number = "12345678901234567890"
    document.save(update_fields=["status", "document_number"])
    client = authenticated_client(manager)

    response = client.delete(_url(school, document, attachment))

    assert response.status_code == 200
    document.refresh_from_db()
    assert document.status == CourseDocumentStatus.ACCEPTED
    assert document.document_number == "12345678901234567890"


def test_view_only_member_cannot_delete_an_attachment():
    _student, manager, school, _enrollment, document = create_document_fixture()
    attachment = _attach(document, manager)
    clerk = create_user(email="clerk-view-only@drively.com")
    create_membership(clerk, school, {"canViewDocuments": True})
    client = authenticated_client(clerk)

    response = client.delete(_url(school, document, attachment))

    assert response.status_code == 403
    assert CourseDocumentAttachment.objects.filter(pk=attachment.pk).exists()


def test_unauthenticated_caller_cannot_delete_an_attachment():
    _student, manager, school, _enrollment, document = create_document_fixture()
    attachment = _attach(document, manager)

    response = APIClient().delete(_url(school, document, attachment))

    assert response.status_code == 401
    assert CourseDocumentAttachment.objects.filter(pk=attachment.pk).exists()


def test_employee_of_another_school_gets_not_found():
    _student, manager, school, _enrollment, document = create_document_fixture()
    attachment = _attach(document, manager)
    outsider = create_user(email="outsider-delete@drively.com")
    client = authenticated_client(outsider)

    response = client.delete(_url(school, document, attachment))

    assert response.status_code == 404
    assert CourseDocumentAttachment.objects.filter(pk=attachment.pk).exists()


def test_manager_of_another_school_cannot_delete_an_attachment():
    """Distinct from `test_employee_of_another_school_gets_not_found`: this
    membership genuinely holds `documents:manage`, just in a different
    school, so the refusal has to come from the tenant scope, not from
    having no capability at all."""
    _student, manager, school, _enrollment, document = create_document_fixture()
    attachment = _attach(document, manager)
    other_school = create_school("OSK Dokumenty Inna Szkola")
    other_manager = create_user(email="other-school-manager@drively.com")
    create_membership(
        other_manager,
        other_school,
        {"canViewDocuments": True, "canManageDocuments": True},
    )
    client = authenticated_client(other_manager)

    response = client.delete(_url(school, document, attachment))

    assert response.status_code == 404
    assert CourseDocumentAttachment.objects.filter(pk=attachment.pk).exists()


def test_branch_scoped_office_member_cannot_delete_another_branchs_attachment():
    """IDENT-02: `documents:manage` alone makes a membership "office" for
    object scope (`_OFFICE_PERMISSION_KEYS`), and an office membership with
    A school-wide membership legitimately reaches the whole school -
    that part is by design, a single "manage documents" capability is meant
    to cover every student, not just an instructor's own.

    What the delete lookup used to skip entirely is the *narrower* case: an
    office member explicitly scoped to one branch (`data_scope=SchoolStaffDataScope.BRANCHES`).
    `enrollment__school=membership.school` does not know branches exist, so
    that membership could delete a scan belonging to a student of a branch it
    was never granted. Scoping through `get_scoped_enrollment_ids`, the same
    predicate `GET` already uses, closes that gap."""
    school = create_school("OSK Dokumenty Oddzialy Usuwanie")
    own_branch = Branch.objects.create(school=school, name="Centrum", city="Warszawa")
    other_branch = Branch.objects.create(school=school, name="Praga", city="Warszawa")
    office_membership = create_membership(
        create_user(email="biuro-oddzial-usuwanie@drively.com"),
        school,
        OFFICE_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    office_membership.branches.set([own_branch])
    own_enrollment = CourseEnrollment.objects.create(
        user=create_user(
            "wlasny-oddzial-kursant@example.com",
            first_name="Ela",
            last_name="Wlasna",
        ),
        school=school,
        branch=own_branch,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    other_enrollment = CourseEnrollment.objects.create(
        user=create_user("obcy-oddzial-kursant@example.com"),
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
    own_attachment = _attach(own_document, office_membership.user, filename="wlasny.pdf")
    other_attachment = _attach(other_document, office_membership.user, filename="obcy.pdf")
    client = authenticated_client(office_membership.user)

    refused = client.delete(_url(school, other_document, other_attachment))
    allowed = client.delete(_url(school, own_document, own_attachment))

    assert refused.status_code == 404
    assert CourseDocumentAttachment.objects.filter(pk=other_attachment.pk).exists()
    assert allowed.status_code == 200
    assert not CourseDocumentAttachment.objects.filter(pk=own_attachment.pk).exists()


def test_attachment_uuid_scoped_to_its_own_document():
    """An attachment uuid taken from a different document of the same school
    must not resolve: the URL names both a document and an attachment, and
    the two have to agree."""
    _student, manager, school, _enrollment, document = create_document_fixture()
    other_enrollment = CourseEnrollment.objects.create(
        user=create_user("other-course-student@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    other_document = CourseDocument.objects.create(
        enrollment=other_enrollment,
        type=CourseDocumentType.MEDICAL_CERTIFICATE,
        status=CourseDocumentStatus.MISSING,
    )
    attachment = _attach(other_document, manager)
    client = authenticated_client(manager)

    response = client.delete(_url(school, document, attachment))

    assert response.status_code == 404
    assert CourseDocumentAttachment.objects.filter(pk=attachment.pk).exists()
