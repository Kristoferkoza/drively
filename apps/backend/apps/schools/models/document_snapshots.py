"""History of generated documents.

A printout renders from current data and cannot answer which version the student actually got, so this records that a version existed, by whom and from which template, with a hash of the payload; a row appears only when the content differs, and the PDF itself is never stored.
"""

import uuid

from django.conf import settings
from django.db import models

from apps.common.db_scope import TenantScopedManager

from .choices import DataSensitivity


class GeneratedDocumentSnapshot(models.Model):
    """One version of one generated document for one course."""

    # It names a person and what they were handed.
    data_sensitivity = DataSensitivity.PERSONAL

    # row level security is the floor inside a request.
    objects = TenantScopedManager()

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    enrollment = models.ForeignKey(
        "schools.CourseEnrollment",
        related_name="document_snapshots",
        on_delete=models.CASCADE,
    )
    # Which document: "completionCertificate", "contract", "theorySchedule"...
    kind = models.CharField(max_length=40)
    template_version = models.CharField(max_length=255, blank=True)
    # SHA-256 of the canonical payload. Enough to prove two generations were the
    # same document without keeping either of them.
    payload_hash = models.CharField(max_length=64)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="generated_document_snapshots",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [
            models.Index(
                fields=("enrollment", "kind", "-created_at"),
                name="doc_snapshot_history_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.kind} {self.payload_hash[:8]} ({self.enrollment_id})"
