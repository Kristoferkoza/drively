"""Training completion certificate (L26-DOC-07).

Art. 27 ust. 4-5 of the driver licensing act lets a school hand out the
certificate of completed training **only** to someone who attended at least 80%
of the theory classes, completed the practical hours in full and passed the
internal exam; the school manager signs it. The gate therefore lives in the
domain, not in a hidden button: a refused attempt is recorded, so "why was this
never issued" has an answer months later.
"""

import uuid

from django.conf import settings
from django.db import models

from apps.common.db_scope import TenantScopedManager

from .choices import DataSensitivity


class TrainingCompletionCertificate(models.Model):
    """A certificate that has actually been issued for one enrollment."""

    # It names a person and their training record.
    data_sensitivity = DataSensitivity.PERSONAL

    # SEC-07: row level security is the floor inside a request.
    objects = TenantScopedManager()

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    enrollment = models.OneToOneField(
        "schools.CourseEnrollment",
        related_name="completion_certificate",
        on_delete=models.CASCADE,
    )
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="completion_certificates",
        on_delete=models.CASCADE,
    )
    # Sequential within a school and year ("7/2026"): a certificate the school
    # hands to an office has to be identifiable by something a human can read
    # back over the phone.
    number = models.CharField(max_length=32)
    issued_at = models.DateTimeField()
    issued_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="issued_completion_certificates",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    # What the statutory conditions looked like at the moment of issue. Kept as
    # a snapshot because the enrollment keeps moving: hours get corrected, exams
    # get re-entered, and a certificate must stay auditable against the state it
    # was actually issued on.
    requirements_snapshot = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-issued_at", "-id")
        constraints = [
            models.UniqueConstraint(
                fields=("school", "number"),
                name="uniq_completion_certificate_number",
            ),
        ]
        indexes = [
            models.Index(fields=("school", "issued_at"), name="completion_cert_school_idx"),
        ]

    def __str__(self) -> str:
        return f"Zaświadczenie {self.number} ({self.enrollment})"


class TrainingCompletionCertificateRefusal(models.Model):
    """A recorded attempt that the statutory gate turned down (L26-DOC-07).

    The refusal is the audit trail the criterion asks for: the system must not
    issue a certificate whose conditions are unmet, and the attempt must leave a
    trace. Issued certificates are their own record, so this table holds only
    what did *not* happen.
    """

    data_sensitivity = DataSensitivity.PERSONAL

    objects = TenantScopedManager()

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    enrollment = models.ForeignKey(
        "schools.CourseEnrollment",
        related_name="completion_certificate_refusals",
        on_delete=models.CASCADE,
    )
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="completion_certificate_refusals",
        on_delete=models.CASCADE,
    )
    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="refused_completion_certificate_requests",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    # Keys of the unmet statutory conditions, plus the measured values behind
    # them — "theory attendance 60%" reads very differently from "no exam yet".
    missing_requirements = models.JSONField(default=list, blank=True)
    requirements_snapshot = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [
            models.Index(fields=("enrollment", "created_at"), name="completion_refusal_idx"),
        ]

    def __str__(self) -> str:
        return f"Odmowa zaświadczenia ({self.enrollment})"
