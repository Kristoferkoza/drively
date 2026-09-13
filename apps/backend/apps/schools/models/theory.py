"""Group theory classes and attendance.

Art. 27 ust. 1 pkt 2a expects a schedule with the date, the place and the hours, and ust. 4 ties the certificate to attending 80% of it, neither of which a hand-kept counter survives; narrow on purpose, a class records who was there and nothing enrols anyone into a group.
"""

import uuid

from django.conf import settings
from django.db import models

from apps.common.db_scope import TenantScopedManager

from .choices import DataSensitivity, TheoryAttendanceStatus


class TheorySession(models.Model):
    """One theory class: when, where, how long and who taught it."""

    # The class itself is school operations, not personal data, who attended
    # is (see TheoryAttendance).
    data_sensitivity = DataSensitivity.OPERATIONAL

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="theory_sessions",
        on_delete=models.CASCADE,
    )
    branch = models.ForeignKey(
        "schools.Branch",
        related_name="theory_sessions",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    topic = models.CharField(max_length=200)
    # Required by the act as part of the schedule: the place the class is held.
    location = models.CharField(max_length=200)
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()
    instructor = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="theory_sessions",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    notes = models.TextField(blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="created_theory_sessions",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-starts_at", "-id")
        constraints = [
            models.CheckConstraint(
                condition=models.Q(ends_at__gt=models.F("starts_at")),
                name="theory_session_ends_after_start",
            ),
        ]
        indexes = [
            models.Index(fields=("school", "starts_at"), name="theory_session_school_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.topic} ({self.starts_at:%Y-%m-%d %H:%M})"


class TheoryAttendance(models.Model):
    """Whether one student was at one theory class.

    Marked and never inferred, an absence being a fact the school records and the certificate gate counts on.
    """

    # It says where a named person was on a given day.
    data_sensitivity = DataSensitivity.PERSONAL

    objects = TenantScopedManager()

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    session = models.ForeignKey(
        TheorySession,
        related_name="attendances",
        on_delete=models.CASCADE,
    )
    enrollment = models.ForeignKey(
        "schools.CourseEnrollment",
        related_name="theory_attendances",
        on_delete=models.CASCADE,
    )
    status = models.CharField(
        max_length=20,
        choices=TheoryAttendanceStatus.choices,
        default=TheoryAttendanceStatus.PRESENT,
    )
    note = models.CharField(max_length=255, blank=True)
    marked_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="marked_theory_attendances",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("enrollment__user__last_name", "enrollment__user__first_name", "id")
        constraints = [
            models.UniqueConstraint(
                fields=("session", "enrollment"),
                name="uniq_theory_attendance_per_session",
            ),
        ]
        indexes = [
            models.Index(fields=("enrollment", "status"), name="theory_attendance_enroll_idx"),
        ]

    def __str__(self) -> str:
        return f"{self.enrollment} @ {self.session} ({self.status})"
