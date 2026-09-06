"""B2C lead: a learner asking one school a question (L26-MKT-01).

The opposite direction to :class:`SchoolLead`, which is a school asking to join
Drively. Here the consumer is the school, and the row holds personal data about
somebody the school has no relationship with yet.

Owner's ruling of 2026-07-31, and the reason the field list is this short: a
name, one contact channel, a category and a short message. Fewer fields means
more inquiries actually sent, and everything beyond "enough to call back" is
data collected from a stranger for no stated purpose. There is deliberately no
surname, no address and no date of birth: the enrollment asks for those, and it
asks after the learner decided.

The single-channel rule is a database constraint rather than a serializer
check, because a lead nobody can answer is not a lead.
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
    # global_scope() out loud instead of quietly reading every school
    # (L26-SEC-09).
    objects = TenantScopedManager()
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="student_leads",
        on_delete=models.CASCADE,
    )
    # QA-28: empty for an inquiry from the public form, which knows nothing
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

    # L26-MKT-04 slice 2. Set when the learner asked for a place in a full
    # offer rather than asking the school a question. It is the same act -
    # somebody leaving a way to be called back - so it is the same row, and the
    # offer is what tells the two apart. Waiting entries are worked oldest
    # first, because a queue that answers the newest arrival is not a queue.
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
