import uuid

from django.db import models


class LicenseCategory(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    code = models.CharField(max_length=16, unique=True)
    name = models.CharField(max_length=80)
    description = models.CharField(max_length=255)
    icon_key = models.CharField(max_length=32, default="car")
    display_order = models.PositiveSmallIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    min_age_years = models.PositiveSmallIntegerField()
    minimum_age_note = models.CharField(max_length=255, blank=True)
    course_start_offset_months = models.PositiveSmallIntegerField(default=3)
    allows_underage_license = models.BooleanField(default=False)
    underage_restriction_note = models.CharField(max_length=255, blank=True)

    requires_guardian_consent_under_18 = models.BooleanField(default=True)
    requires_medical_certificate = models.BooleanField(default=True)
    requires_psychological_certificate = models.BooleanField(default=False)

    requires_existing_license_category = models.CharField(max_length=16, blank=True)
    existing_license_min_years = models.PositiveSmallIntegerField(null=True, blank=True)
    alternative_min_age_years = models.PositiveSmallIntegerField(null=True, blank=True)
    alternative_requires_existing_license_category = models.CharField(max_length=16, blank=True)
    alternative_existing_license_min_years = models.PositiveSmallIntegerField(null=True, blank=True)

    is_professional = models.BooleanField(default=False)
    professional_qualification_note = models.TextField(blank=True)
    legal_note = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("display_order", "code")
        indexes = [
            models.Index(fields=("code",)),
            models.Index(fields=("is_active", "display_order")),
        ]

    def __str__(self) -> str:
        return f"{self.code} - {self.description}"
