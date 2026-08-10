import uuid

from django.conf import settings
from django.db import models

from apps.common.db_scope import TenantScopedManager

from .choices import CourseDocumentStatus, CourseDocumentType, DataSensitivity
from .utils import course_document_attachment_upload_path, private_document_storage


class CourseDocument(models.Model):
    # ABAC-03: PKK, medical certificates, guardian consents, the record is
    # about a person's paperwork, so the whole entity carries the tag.
    data_sensitivity = DataSensitivity.PERSONAL

    # SEC-07: row level security is the floor inside a request; outside one this
    # refuses to answer at all rather than answering for every school.
    objects = TenantScopedManager()

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    enrollment = models.ForeignKey(
        "schools.CourseEnrollment",
        related_name="documents",
        on_delete=models.CASCADE,
    )
    type = models.CharField(
        max_length=32,
        choices=CourseDocumentType.choices,
    )
    status = models.CharField(
        max_length=20,
        choices=CourseDocumentStatus.choices,
        default=CourseDocumentStatus.MISSING,
    )
    document_number = models.CharField(max_length=64, blank=True)
    note = models.CharField(max_length=255, blank=True)
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="verified_course_documents",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    verified_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("type", "id")
        constraints = [
            models.UniqueConstraint(
                fields=("enrollment", "type"),
                name="uniq_course_doc_type",
            ),
        ]
        indexes = [
            models.Index(fields=("enrollment", "type"), name="course_doc_enroll_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.enrollment} - {self.type} ({self.status})"


class CourseDocumentAttachment(models.Model):
    data_sensitivity = DataSensitivity.PERSONAL

    objects = TenantScopedManager()

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    document = models.ForeignKey(
        "schools.CourseDocument",
        related_name="attachments",
        on_delete=models.CASCADE,
    )
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="uploaded_course_document_attachments",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    file = models.FileField(
        upload_to=course_document_attachment_upload_path,
        storage=private_document_storage,
    )
    original_filename = models.CharField(max_length=255)
    content_type = models.CharField(max_length=120, blank=True)
    size = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [
            models.Index(fields=("document", "-created_at"), name="course_doc_attach_doc_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.original_filename} ({self.document})"
