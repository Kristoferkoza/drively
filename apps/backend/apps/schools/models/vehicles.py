import uuid

from django.db import models
from django.utils import timezone

from .choices import SchoolVehicleStatus, VehicleTransmission


class SchoolVehicle(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="vehicles",
        on_delete=models.CASCADE,
    )
    # Denormalized branch scope (IDENT-02): a vehicle belongs to exactly one
    # branch. Nullable during rollout; PROTECT so a branch cannot be deleted
    # while resources still point at it (branches are deactivated, not deleted).
    branch = models.ForeignKey(
        "schools.Branch",
        related_name="vehicles",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    brand = models.CharField(max_length=120)
    model = models.CharField(max_length=120)
    year = models.PositiveSmallIntegerField()
    registration_number = models.CharField(max_length=32, blank=True)
    license_category = models.ForeignKey(
        "licensing.LicenseCategory",
        related_name="school_vehicles",
        on_delete=models.PROTECT,
    )
    transmission = models.CharField(
        max_length=20,
        choices=VehicleTransmission.choices,
        default=VehicleTransmission.MANUAL,
    )
    status = models.CharField(
        max_length=20,
        choices=SchoolVehicleStatus.choices,
        default=SchoolVehicleStatus.ACTIVE,
    )
    inspection_valid_until = models.DateField(null=True, blank=True)
    insurance_valid_until = models.DateField(null=True, blank=True)
    # OC (insurance_valid_until) is mandatory liability; autocasco is the
    # optional comprehensive cover a school may also want to track (FLO-01).
    autocasco_valid_until = models.DateField(null=True, blank=True)
    service_notes = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("license_category__display_order", "brand", "model")
        constraints = [
            models.UniqueConstraint(
                fields=("school", "registration_number"),
                condition=~models.Q(registration_number=""),
                name="uniq_school_vehicle_registration",
            ),
        ]
        indexes = [
            models.Index(fields=("school", "status"), name="school_vehicle_status_idx"),
            models.Index(
                fields=("school", "is_active"),
                name="school_vehicle_active_idx",
            ),
        ]

    def __str__(self) -> str:
        registration = f" · {self.registration_number}" if self.registration_number else ""
        return f"{self.brand} {self.model}{registration} ({self.license_category.code})"

    def save(self, *args, **kwargs):
        self.is_active = self.status == SchoolVehicleStatus.ACTIVE
        update_fields = kwargs.get("update_fields")
        if update_fields is not None and "status" in update_fields:
            kwargs["update_fields"] = set(update_fields) | {"is_active"}
        super().save(*args, **kwargs)

    @property
    def is_inspection_expired(self) -> bool:
        """Whether the mandatory technical inspection has already lapsed.

        A vehicle with no recorded date is treated as compliant (QA-WEB-070):
        an empty field means the school never tracked the date, not that it
        expired, the same rule the staff certificate expiry provider uses.
        """
        return (
            self.inspection_valid_until is not None
            and self.inspection_valid_until < timezone.localdate()
        )

    @property
    def is_insurance_expired(self) -> bool:
        """Whether the mandatory liability insurance (OC) has already lapsed."""
        return (
            self.insurance_valid_until is not None
            and self.insurance_valid_until < timezone.localdate()
        )
