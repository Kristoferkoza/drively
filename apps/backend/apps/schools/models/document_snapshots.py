"""History of generated documents (L26-DOC-04).

A printout is always rendered from current data, which cannot answer the one
question an inspection asks: *which version did the student actually get*. Hours
get corrected, an instructor changes, a template is fixed — and the sheet handed
over in March stops being reproducible in June.

This records that a version existed: who generated it, when, for which course,
from which template, and a hash of the payload it was built from.

**A new row appears only when the content actually differs.** Recording every
view would turn a page refresh into an audit event and bury the three real
versions among hundreds of identical ones. What matters is that the document
changed, not that someone looked at it.

The PDF itself is deliberately not stored — the spec says so, and it is right:
the payload hash proves what was generated without keeping a copy of a document
containing personal data for ten years.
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

    # SEC-07: row level security is the floor inside a request.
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
