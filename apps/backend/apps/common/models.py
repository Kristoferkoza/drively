import uuid

from django.conf import settings
from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType
from django.db import models


class DemoSeedRecord(models.Model):
    """Registry row linking a synthetic seed target to the object it created.

    Only rows explicitly registered here are ever treated as synthetic data,
    so real school/course data is never at risk during scenario cleanup.
    """

    scenario_key = models.CharField(max_length=255, db_index=True)
    run_id = models.CharField(max_length=64, blank=True, default="")
    content_type = models.ForeignKey(ContentType, on_delete=models.CASCADE)
    object_id = models.PositiveBigIntegerField()
    content_object = GenericForeignKey("content_type", "object_id")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("scenario_key", "id")
        constraints = [
            models.UniqueConstraint(
                fields=("content_type", "object_id"),
                name="uniq_demo_seed_record_target",
            ),
        ]
        indexes = [
            models.Index(fields=("scenario_key",), name="demo_seed_record_scenario_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.scenario_key} -> {self.content_type}#{self.object_id}"


class SupportSurface(models.TextChoices):
    WEB_APP = "WEB_APP", "Panel na webie"
    WEB_PUBLIC = "WEB_PUBLIC", "Strona publiczna"
    MOBILE = "MOBILE", "Aplikacja mobilna"


class SupportReportStatus(models.TextChoices):
    NEW = "NEW", "Nowe"
    IN_REVIEW = "IN_REVIEW", "W obsłudze"
    RESOLVED = "RESOLVED", "Rozwiązane"
    REJECTED = "REJECTED", "Odrzucone"


class SupportReport(models.Model):
    """A problem report filed from any surface (L26-OPER-05).

    ``route`` is the client-supplied page path, not a matched Django URL
    pattern - it is stored as ordinary content, and unlike
    ``observability.request_route`` it must never be passed to ``log_event``,
    since a caller can put anything in it.
    """

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    surface = models.CharField(max_length=16, choices=SupportSurface.choices)
    status = models.CharField(
        max_length=16,
        choices=SupportReportStatus.choices,
        default=SupportReportStatus.NEW,
    )
    subject = models.CharField(max_length=160)
    message = models.TextField()
    reporter = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="support_reports",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    contact_email = models.EmailField(blank=True)
    app_version = models.CharField(max_length=32, blank=True)
    route = models.CharField(max_length=200, blank=True)
    correlation_id = models.CharField(max_length=64, blank=True)
    handled_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="handled_support_reports",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    first_responded_at = models.DateTimeField(null=True, blank=True)
    resolution_note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=("status", "created_at")),
            models.Index(fields=("reporter", "status")),
        ]
        constraints = [
            # An anonymous report with no contact channel can never receive a
            # response, which would make "zapisany czas pierwszej odpowiedzi"
            # unreachable for the one surface (web publiczny) that has no
            # account to fall back on. Note: this constraint means a hard
            # ``User`` delete (not the product's anonymize-only path, see
            # apps/users/services/anonymization.py) would fail closed on a
            # contact_email-less report whose reporter it SET_NULLs - correct
            # to refuse rather than silently violate the rule above, but
            # worth knowing if a hard delete path is ever added.
            models.CheckConstraint(
                condition=models.Q(reporter__isnull=False) | ~models.Q(contact_email=""),
                name="support_report_anonymous_has_contact",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.surface}: {self.subject}"
