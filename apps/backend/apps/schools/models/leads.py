"""B2B lead: a driving school asking to join Drively, not a learner asking a school.

It holds what a phone conversation needs and nothing that would slow the form down, ``source`` falls back to ``ORGANIC`` rather than store an unrecognised value, and the status timestamps make time-to-contact a measurement rather than a memory.
"""

import uuid

from django.conf import settings
from django.db import models

from apps.common.db_scope import TenantScopedManager

from .choices import (
    SchoolLeadCity,
    SchoolLeadDeclineReason,
    SchoolLeadInstructorCount,
    SchoolLeadSource,
    SchoolLeadStatus,
)


class SchoolLead(models.Model):
    # An enquiry is Drively's own record about a school with no account yet,
    # so reading leads crosses every school by nature and code outside a
    # request says global_scope() rather than get the table by forgetting.
    objects = TenantScopedManager()

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)

    school_name = models.CharField(max_length=200)
    city = models.CharField(max_length=16, choices=SchoolLeadCity.choices)
    city_other = models.CharField(max_length=100, blank=True)
    contact_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=32)
    email = models.EmailField()
    instructor_count = models.CharField(max_length=16, choices=SchoolLeadInstructorCount.choices)
    # A list of SchoolLeadInterest values. Nothing branches on it, it is read
    # by a human preparing for the call, so a checkbox column per answer would
    # buy a migration for every future answer and pay nothing back.
    interests = models.JSONField(default=list, blank=True)

    contact_consent = models.BooleanField()
    marketing_consent = models.BooleanField(default=False)
    # Which checkbox text was agreed to (art. 7(1) GDPR), the moment being the
    # row's own created_at, and blank when nothing was agreed to.
    marketing_consent_version = models.CharField(max_length=16, blank=True, default="")

    source = models.CharField(
        max_length=16,
        choices=SchoolLeadSource.choices,
        default=SchoolLeadSource.ORGANIC,
    )
    status = models.CharField(
        max_length=16,
        choices=SchoolLeadStatus.choices,
        default=SchoolLeadStatus.NEW,
    )
    decline_reason = models.CharField(
        max_length=16,
        choices=SchoolLeadDeclineReason.choices,
        blank=True,
    )
    decline_note = models.CharField(max_length=500, blank=True)
    team_notes = models.TextField(blank=True)

    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="assigned_school_leads",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    # The school this enquiry became, so the funnel can be read backwards: a
    # school that exists but no longer knows which lead brought it in is the
    # reason conversion rates get argued about instead of measured.
    created_school = models.ForeignKey(
        "schools.DrivingSchool",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="originating_leads",
    )
    status_changed_at = models.DateTimeField(null=True, blank=True)
    status_changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="changed_school_leads",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    anonymized_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [
            models.Index(fields=("status", "-created_at"), name="school_lead_status_idx"),
            models.Index(fields=("city", "-created_at"), name="school_lead_city_idx"),
        ]
        constraints = [
            # A refusal without a reason costs the test its answer, the share of
            # "because of the commission" being what the pricing is measured
            # against, and the admin form is not the only way in.
            models.CheckConstraint(
                condition=~models.Q(status=SchoolLeadStatus.DECLINED)
                | ~models.Q(decline_reason=""),
                name="school_lead_declined_needs_reason",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.school_name} ({self.get_status_display()})"

    def clean(self):
        """Turn the constraint into a readable admin error instead of a 500."""
        from django.core.exceptions import ValidationError

        if self.status == SchoolLeadStatus.DECLINED and not self.decline_reason:
            raise ValidationError({"decline_reason": "Odmowa wymaga podania powodu."})

    @property
    def city_label(self) -> str:
        """City as a human reads it, the typed-in one wins over ``OTHER``."""
        if self.city == SchoolLeadCity.OTHER and self.city_other:
            return self.city_other
        return self.get_city_display()
