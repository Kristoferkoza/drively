"""Practice hours the office adds to a course after enrolment."""

from django.conf import settings
from django.db import models

from apps.common.db_scope import TenantScopedManager
from apps.common.models import UuidModel

from .office_choices import DataSensitivity


class CoursePracticeHoursAddition(UuidModel):
    """Hours added to a course's practice limit, why, and for how much when they were sold."""

    data_sensitivity = DataSensitivity.FINANCIAL

    # row level security is the floor inside a request.
    objects = TenantScopedManager()

    enrollment = models.ForeignKey(
        "schools.CourseEnrollment",
        related_name="practice_hours_additions",
        on_delete=models.CASCADE,
    )
    hours = models.DecimalField(max_digits=4, decimal_places=1)
    reason = models.CharField(max_length=255)
    # Whole złote, kept when the instalment it created is later deleted.
    amount = models.PositiveIntegerField(null=True, blank=True)
    installment = models.ForeignKey(
        "schools.CourseInstallment",
        related_name="practice_hours_additions",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="added_course_practice_hours",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("created_at", "id")

    def __str__(self) -> str:
        return f"+{self.hours} godz. jazd"
