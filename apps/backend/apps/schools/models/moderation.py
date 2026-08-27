import uuid

from django.conf import settings
from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType
from django.db import models


class ContentReportReason(models.TextChoices):
    OFFENSIVE = "OFFENSIVE", "Obraźliwa treść"
    SPAM = "SPAM", "Spam lub reklama"
    HARASSMENT = "HARASSMENT", "Nękanie"
    OTHER = "OTHER", "Inny powód"


class ContentReportStatus(models.TextChoices):
    NEW = "NEW", "Nowe"
    RESOLVED = "RESOLVED", "Rozpatrzone"


class ContentReport(models.Model):
    """A user's report of a review or a chat message (Apple 1.2, QA-STORE-005).

    Points at its target through a GenericForeignKey (same pattern as
    ``apps.common.models.DemoSeedRecord``) so reviews and chat messages share one
    queue instead of one report table per surface. Reporting never hides the
    target by itself: a moderator resolves the report, and only resolving a
    review report as founded flips ``SchoolReview.status`` to ``HIDDEN``.
    """

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="content_reports_filed",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    object_id = models.PositiveBigIntegerField()
    content_object = GenericForeignKey("content_type", "object_id")
    reason = models.CharField(max_length=20, choices=ContentReportReason.choices)
    note = models.TextField(blank=True)
    status = models.CharField(
        max_length=20,
        choices=ContentReportStatus.choices,
        default=ContentReportStatus.NEW,
    )
    resolved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="content_reports_resolved",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    resolution_note = models.TextField(blank=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [
            models.Index(fields=("status", "-created_at")),
            models.Index(fields=("content_type", "object_id")),
        ]
        # Read as "schools.manage_content_moderation" by IsContentModerator
        # across the whole moderation queue, not just this model.
        permissions = [
            ("manage_content_moderation", "Can manage content moderation"),
        ]

    def __str__(self) -> str:
        return f"{self.get_reason_display()} -> {self.content_type}#{self.object_id}"
