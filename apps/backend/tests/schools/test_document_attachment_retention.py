"""L26-SEC-02: stored scans die with their rows, and expire on their own.

Every assertion here is about the file on disk, not the row. The row was never
the problem — Django deletes it happily — while the scan behind it used to
survive every cascade with nothing left pointing at it.
"""

from datetime import date, timedelta

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.utils import timezone

from apps.schools.models import (
    CourseDocument,
    CourseDocumentAttachment,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
)
from apps.schools.services.document_retention import purge_expired_document_attachments
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db


def _attachment(*, status="ACTIVE", age_months=0, email="retention-student@example.com"):
    """Create one attachment with a real stored file, aged `age_months` back."""
    enrollment = CourseEnrollment.objects.create(
        user=create_user(email, first_name="Jan", last_name="Kursant"),
        school=create_school(f"OSK Retencja {email}"),
        category="B",
        course_label="Standardowy",
        status=status,
        started_at=date(2026, 1, 10),
    )
    document = CourseDocument.objects.create(
        enrollment=enrollment,
        type=CourseDocumentType.MEDICAL_CERTIFICATE,
        status=CourseDocumentStatus.PENDING,
    )
    attachment = CourseDocumentAttachment.objects.create(
        document=document,
        file=SimpleUploadedFile("orzeczenie.pdf", b"%PDF-1.4 scan", "application/pdf"),
        original_filename="orzeczenie.pdf",
        content_type="application/pdf",
        size=13,
    )
    if age_months:
        aged = timezone.now() - timedelta(days=31 * age_months)
        CourseDocumentAttachment.objects.filter(pk=attachment.pk).update(created_at=aged)
    return enrollment, attachment


def _stored(attachment):
    return attachment.file.storage.exists(attachment.file.name)


def test_deleting_an_attachment_removes_its_stored_file(
    settings, tmp_path, django_capture_on_commit_callbacks
):
    settings.MEDIA_ROOT = tmp_path
    _enrollment, attachment = _attachment()
    assert _stored(attachment)

    with django_capture_on_commit_callbacks(execute=True):
        attachment.delete()

    assert not _stored(attachment)


def test_deleting_the_enrollment_removes_attachment_files(
    settings, tmp_path, django_capture_on_commit_callbacks
):
    """The cascade is the real leak: nothing in it ever touched storage."""
    settings.MEDIA_ROOT = tmp_path
    enrollment, attachment = _attachment(email="retention-cascade@example.com")

    with django_capture_on_commit_callbacks(execute=True):
        enrollment.delete()

    assert not CourseDocumentAttachment.objects.filter(pk=attachment.pk).exists()
    assert not _stored(attachment)


def test_attachment_within_the_window_survives_the_purge(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    _enrollment, attachment = _attachment(status="INACTIVE", age_months=23)

    assert purge_expired_document_attachments() == 0

    assert CourseDocumentAttachment.objects.filter(pk=attachment.pk).exists()
    assert _stored(attachment)


def test_expired_attachment_of_a_finished_course_is_purged_with_its_file(
    settings, tmp_path, django_capture_on_commit_callbacks
):
    settings.MEDIA_ROOT = tmp_path
    _enrollment, attachment = _attachment(status="INACTIVE", age_months=25)

    with django_capture_on_commit_callbacks(execute=True):
        assert purge_expired_document_attachments() == 1

    assert not CourseDocumentAttachment.objects.filter(pk=attachment.pk).exists()
    assert not _stored(attachment)


def test_expired_attachment_of_a_running_course_is_kept(settings, tmp_path):
    """An overrunning course still needs its paperwork; age alone never wins."""
    settings.MEDIA_ROOT = tmp_path
    _enrollment, attachment = _attachment(status="ACTIVE", age_months=25)

    assert purge_expired_document_attachments() == 0

    assert CourseDocumentAttachment.objects.filter(pk=attachment.pk).exists()
    assert _stored(attachment)


def test_dry_run_reports_without_deleting(settings, tmp_path, capsys):
    settings.MEDIA_ROOT = tmp_path
    _enrollment, attachment = _attachment(status="INACTIVE", age_months=25)

    call_command("purge_expired_document_attachments", "--dry-run")

    assert "1 attachment(s) due" in capsys.readouterr().out
    assert CourseDocumentAttachment.objects.filter(pk=attachment.pk).exists()
    assert _stored(attachment)
