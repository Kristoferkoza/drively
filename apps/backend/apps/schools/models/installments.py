"""Instalments a school agrees with a student.

The schedule rather than a payment gateway, money arriving by transfer or in cash being recorded by the office, and an overdue instalment warns whoever schedules a lesson rather than blocking: a product that refuses to teach over a few days' delay makes the relationship worse and not the cash flow better.
"""

from django.conf import settings
from django.db import models

from apps.common.db_scope import TenantScopedManager
from apps.common.models import TimeStampedModel, UuidModel

from .office_choices import DataSensitivity


class CourseInstallment(UuidModel, TimeStampedModel):
    """One agreed payment towards a course."""

    data_sensitivity = DataSensitivity.FINANCIAL

    # row level security is the floor inside a request.
    objects = TenantScopedManager()

    enrollment = models.ForeignKey(
        "schools.CourseEnrollment",
        related_name="installments",
        on_delete=models.CASCADE,
    )
    # Whole złote, like every other amount in the product (offers, payments).
    amount = models.PositiveIntegerField()
    due_on = models.DateField()
    paid_at = models.DateTimeField(null=True, blank=True)
    note = models.CharField(max_length=255, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="created_course_installments",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )

    class Meta:
        ordering = ("due_on", "created_at", "id")
        indexes = [
            models.Index(fields=("enrollment", "due_on"), name="installment_due_idx"),
        ]

    def __str__(self) -> str:
        return f"Rata {self.amount} zł na {self.due_on}"

    @property
    def is_paid(self) -> bool:
        return self.paid_at is not None
