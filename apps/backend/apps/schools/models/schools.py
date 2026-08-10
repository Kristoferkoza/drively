import uuid

from django.core.exceptions import ValidationError
from django.db import models

from .utils import (
    SCHOOL_JOIN_CODE_LENGTH,
    generate_school_join_code,
    generate_unique_school_slug,
)

GOOGLE_MAPS_SEARCH_URL = "https://www.google.com/maps/search/?api=1&query="


class DrivingSchool(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    join_code = models.CharField(
        max_length=SCHOOL_JOIN_CODE_LENGTH,
        unique=True,
        default=generate_school_join_code,
    )
    # A shared secret is only safe while it can be taken back (ONB-03): the
    # school can rotate the code or close the door entirely without rotating.
    join_code_enabled = models.BooleanField(default=True)
    name = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255, blank=True, unique=True)
    description = models.TextField(blank=True)
    city = models.CharField(max_length=120)
    street = models.CharField(max_length=255, blank=True)
    postal_code = models.CharField(max_length=16, blank=True)
    latitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )
    longitude = models.DecimalField(
        max_digits=9,
        decimal_places=6,
        null=True,
        blank=True,
    )
    phone = models.CharField(max_length=32, blank=True)
    email = models.EmailField(blank=True)
    website = models.URLField(blank=True)
    image_url = models.URLField(blank=True)
    logo_url = models.URLField(blank=True)
    opening_hours = models.CharField(max_length=255, blank=True)
    # No `rating` / `review_count` columns here. They existed, nothing ever
    # recomputed them, and one API response ended up carrying "rating: 0"
    # alongside five reviews. Both numbers are annotated from the reviews by
    # `selectors/review_stats.py`.
    pass_rate = models.PositiveSmallIntegerField(default=0)
    cancellation_policy_hours = models.PositiveSmallIntegerField(default=24)
    documentation_workflow_enabled = models.BooleanField(default=True)
    documentation_reminder_hours = models.PositiveSmallIntegerField(default=72)
    documentation_escalation_hours = models.PositiveSmallIntegerField(default=168)

    registry_number = models.CharField(max_length=120, blank=True)
    registry_authority = models.CharField(max_length=255, blank=True)
    registry_verified_at = models.DateTimeField(null=True, blank=True)
    is_registry_verified = models.BooleanField(default=False)
    # Provenance of the publicly sourced profile data (L26-DATA-08), kept
    # deliberately separate from the registry fields above. `data_source_url` is
    # the public page the identity data (address, phone, e-mail) was read from
    # and `data_verified_at` is the calendar day it was last confirmed there --
    # a day-level fact, which is why it is a DateField rather than a timestamp.
    # A school can have verified source data while its entry in the official OSK
    # register stays unconfirmed, so the two must never be collapsed into one.
    data_source_url = models.URLField(blank=True)
    data_verified_at = models.DateField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("name", "city")
        indexes = [
            models.Index(fields=("uuid",)),
            models.Index(fields=("join_code",), name="schools_ds_join_code_idx"),
            models.Index(fields=("is_active", "city")),
            models.Index(fields=("is_active", "is_registry_verified")),
            models.Index(
                fields=("is_active", "latitude", "longitude"),
                name="schools_ds_active_loc_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.name} ({self.city})"

    @property
    def address(self) -> str:
        return ", ".join(part for part in [self.street, self.postal_code] if part)

    @property
    def has_location(self) -> bool:
        return self.latitude is not None and self.longitude is not None

    @property
    def google_maps_url(self) -> str | None:
        if not self.has_location:
            return None
        return f"{GOOGLE_MAPS_SEARCH_URL}{self.latitude},{self.longitude}"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = generate_unique_school_slug(type(self), self.name, exclude_pk=self.pk)
        super().save(*args, **kwargs)

    def clean(self):
        super().clean()
        if self.documentation_escalation_hours <= self.documentation_reminder_hours:
            raise ValidationError(
                {
                    "documentation_escalation_hours": "Termin eskalacji musi być dłuższy niż termin przypomnienia."
                }
            )
