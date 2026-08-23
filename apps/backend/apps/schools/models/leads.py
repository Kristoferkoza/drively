"""B2B lead: a driving school asking to join Drively (L26-SUPPLY-01).

Not to be confused with a student lead to a school (MKT-01), the direction is
the opposite one. This row is the cheapest possible test of whether schools
will enter the marketplace at all, so it holds exactly what a phone
conversation needs and nothing that would slow the form down: no account, no
tax id, no price list.

``source`` is attribution, so it does arrive from the entry link (§ 2), but an
unrecognised value falls back to ``ORGANIC`` instead of being stored, because a
funnel that can be filled with arbitrary strings measures nothing. The funnel
timestamps (``status_changed_at``/``status_changed_by``) exist for the same
reason: time-to-contact has to be a measurement, not a memory, or the SLA in
§ 5 is unenforceable.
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
    # An enquiry is Drively's own record about a school that has no account
    # yet, so it is not tenant data in the usual sense. It gained a direct
    # foreign key to DrivingSchool when the funnel started recording what a
    # lead became, and the coverage gate is right to ask about it: reading
    # leads crosses every school by nature, so code outside a request has to
    # say global_scope() rather than get the whole table by forgetting
    # (L26-SEC-09).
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
    # Which checkbox text was agreed to (QA-MAIL-004, art. 7(1) GDPR); the
    # moment is already the row's own created_at, this form is submitted once.
    # Blank when marketing_consent is False: nothing was agreed to, so there is
    # no version to name.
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
            # A refusal without a reason is the one outcome that costs the test
            # its answer: the share of "because of the commission" is what PAY-01
            # is measured against (§ 1). Enforced in the database because the
            # admin form is not the only way a row can be written.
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
