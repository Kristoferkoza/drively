"""Instalments a school agrees with a student (L26-FIN-02).

Paying a driving course in instalments is the industry standard, not an
add-on: an advance of 900-1500 zł and the rest during the course is what
schools actually do. The product knew only about one online payment per
enrollment, so everything a school arranged by hand lived outside it.

This is the schedule, not a payment gateway. Money that arrives by transfer or
in cash is recorded by the office; the amount due, the date it is due and the
date it was actually paid are what the school needs to answer "can this student
keep driving".

Deliberately no automatic block: the owner's decision (2026-07-26, question 10)
is that an overdue instalment **warns** whoever schedules a lesson and leaves
the decision with the school. A product that refuses to teach a student over a
few days' delay makes the school's relationship worse, not its cash flow better.
"""

import uuid

from django.conf import settings
from django.db import models

from apps.common.db_scope import TenantScopedManager

from .choices import DataSensitivity


class CourseInstallment(models.Model):
    """One agreed payment towards a course."""

    data_sensitivity = DataSensitivity.FINANCIAL

    # SEC-07: row level security is the floor inside a request.
    objects = TenantScopedManager()

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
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
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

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
