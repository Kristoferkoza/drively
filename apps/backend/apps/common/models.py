import uuid

from django.conf import settings
from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType
from django.db import models


def fit_to_column(model, field_name: str, value: str) -> str:
    """A copy built from several fields cut to the one column it is kept in.

    A first and a last name of 150 each make a full name of 301, longer than any snapshot.
    """
    return value[: model._meta.get_field(field_name).max_length].rstrip()


class UuidModel(models.Model):
    """The public identifier an API-facing row carries beside its integer key."""

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)

    class Meta:
        abstract = True


class TimeStampedModel(models.Model):
    """Creation and last-change instants, set on the way through the database."""

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class DemoSeedRecord(models.Model):
    """Registry row linking a synthetic seed target to the object it created.

    Only what is registered here is ever treated as synthetic, so cleanup never reaches real data.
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


class SupportReport(UuidModel, TimeStampedModel):
    """A problem report filed from any surface.

    ``route`` is the client-supplied page path rather than a matched pattern, so it is ordinary content and never reaches ``log_event``.
    """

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

    class Meta:
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=("status", "created_at")),
            models.Index(fields=("reporter", "status")),
        ]
        constraints = [
            # An anonymous report with no contact channel can never be answered,
            # and the public web is the one surface with no account to fall back
            # on. A hard user delete would fail closed here, which is correct.
            models.CheckConstraint(
                condition=models.Q(reporter__isnull=False) | ~models.Q(contact_email=""),
                name="support_report_anonymous_has_contact",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.surface}: {self.subject}"
