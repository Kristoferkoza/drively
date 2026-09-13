"""B2C lead: a learner asking one school a question.

The opposite direction to :class:`SchoolLead`, and the field list is short on purpose: a name, one contact channel, a category and a message, because everything beyond "enough to call back" is data collected from a stranger for no stated purpose. The single-channel rule is a database constraint, a lead nobody can answer not being one.
"""

import uuid

from django.conf import settings
from django.db import models

from apps.common.db_scope import TenantScopedManager

from .choices import StudentLeadStatus


class StudentLead(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)

    # The floor is two things: the policy from migration 0101 inside a request,
    # and this manager outside one, so a command that reads inquiries has to say
    # global_scope() out loud instead of quietly reading every school.
    objects = TenantScopedManager()
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="student_leads",
        on_delete=models.CASCADE,
    )
    # empty for an inquiry from the public form, which knows nothing
    # of branches; empty means visible to the whole school, see
    # `apply_branch_scope_or_unfiled`.
    branch = models.ForeignKey(
        "schools.Branch",
        related_name="student_leads",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    category = models.ForeignKey(
        "licensing.LicenseCategory",
        related_name="student_leads",
        on_delete=models.PROTECT,
    )

    # Set when the learner asked for a place in a full offer rather than asking
    # a question: the same act, so the same row, and the offer tells them apart.
    # Worked oldest first, a queue answering the newest arrival not being one.
    course_offer = models.ForeignKey(
        "schools.SchoolCourseOffer",
        related_name="waiting_leads",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
    )

    # First name only. The school calls the person by it; nothing else needs it.
    name = models.CharField(max_length=100)
    phone = models.CharField(max_length=32, blank=True)
    email = models.EmailField(blank=True)
    message = models.CharField(max_length=1000, blank=True)

    status = models.CharField(
        max_length=16,
        choices=StudentLeadStatus.choices,
        default=StudentLeadStatus.NEW,
    )
    # Who moved the row and when, so "nobody called back" is a measurable claim
    # rather than an argument between the owner and the front desk.
    handled_at = models.DateTimeField(null=True, blank=True)
    handled_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="handled_student_leads",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [
            models.Index(fields=("school", "status", "-created_at"), name="student_lead_queue_idx"),
        ]
        constraints = [
            models.CheckConstraint(
                condition=~models.Q(phone="") | ~models.Q(email=""),
                name="student_lead_needs_one_channel",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.name} - kat. {self.category.code} ({self.get_status_display()})"

    @property
    def is_waiting_for_seat(self) -> bool:
        return self.course_offer_id is not None

    @property
    def contact_channel(self) -> str:
        """The channel the learner chose, as the person who calls reads it."""
        return self.phone or self.email
