"""Training completion certificate.

Art. 27 ust. 4-5 sets the conditions and has the manager sign, so the gate lives in the domain rather than in a hidden button, and a refused attempt is recorded.
"""

from django.conf import settings
from django.core.serializers.json import DjangoJSONEncoder
from django.db import models

from apps.common.db_scope import TenantScopedManager
from apps.common.models import TimeStampedModel, UuidModel

from .office_choices import DataSensitivity


class TrainingCompletionCertificate(UuidModel, TimeStampedModel):
    """A certificate that has actually been issued for one enrollment."""

    # It names a person and their training record.
    data_sensitivity = DataSensitivity.PERSONAL

    # row level security is the floor inside a request.
    objects = TenantScopedManager()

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
    # What the statutory conditions looked like at the moment of issue: the
    # enrollment keeps moving and the certificate stays auditable against the
    # state it was issued on.
    requirements_snapshot = models.JSONField(default=dict, blank=True)
    # The rest of what the sheet states, as it stood at issue: a reprint under the
    # same number must not follow a later rename, edit or account deletion.
    issued_details = models.JSONField(default=dict, blank=True, encoder=DjangoJSONEncoder)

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


class TrainingCompletionCertificateRefusal(UuidModel):
    """A recorded attempt that the statutory gate turned down.

    Issued certificates are their own record, so this table holds only what did not happen.
    """

    data_sensitivity = DataSensitivity.PERSONAL

    objects = TenantScopedManager()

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
    # them, "theory attendance 60%" reads very differently from "no exam yet".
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
