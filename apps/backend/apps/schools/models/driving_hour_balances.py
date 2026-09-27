from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from apps.common.models import TimeStampedModel, UuidModel

from .choices import (
    DrivingHourBalanceStatus,
    SchoolServiceOrderStatus,
)


class DrivingHourBalance(UuidModel, TimeStampedModel):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="driving_hour_balances",
        on_delete=models.CASCADE,
    )
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="driving_hour_balances",
        on_delete=models.CASCADE,
    )
    service = models.ForeignKey(
        "schools.SchoolService",
        related_name="driving_hour_balances",
        on_delete=models.PROTECT,
    )
    service_order = models.OneToOneField(
        "schools.SchoolServiceOrder",
        related_name="driving_hour_balance",
        on_delete=models.CASCADE,
    )
    category = models.ForeignKey(
        "licensing.LicenseCategory",
        related_name="driving_hour_balances",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    status = models.CharField(
        max_length=20,
        choices=DrivingHourBalanceStatus.choices,
        default=DrivingHourBalanceStatus.ACTIVE,
    )
    purchased_units = models.DecimalField(
        max_digits=6,
        decimal_places=2,
        validators=[
            MinValueValidator(Decimal("1.00")),
            MaxValueValidator(Decimal("100.00")),
        ],
    )
    used_units = models.DecimalField(
        max_digits=6,
        decimal_places=2,
        default=Decimal("0.00"),
    )
    unit_label = models.CharField(max_length=32, default="godz.")
    expires_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("school__name", "user__email", "-created_at")
        constraints = [
            models.CheckConstraint(
                condition=models.Q(used_units__lte=models.F("purchased_units")),
                name="dh_balance_units_lte_paid",
            ),
        ]
        indexes = [
            models.Index(
                fields=("user", "status"),
                name="dh_balance_user_status_idx",
            ),
            models.Index(
                fields=("school", "status"),
                name="dh_balance_school_status_idx",
            ),
            models.Index(
                fields=("service", "status"),
                name="dh_balance_service_status_idx",
            ),
            models.Index(
                fields=("category", "status"),
                name="dh_balance_category_status_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.service.name} - {self.user} ({self.available_units}/{self.purchased_units})"

    @property
    def available_units(self):
        return max(self.purchased_units - self.used_units, Decimal("0.00"))

    def consume_units(self, units) -> None:
        if units <= 0:
            raise ValidationError(
                "Liczba wykorzystywanych godzin musi być dodatnia.", code="units_not_positive"
            )
        if self.status != DrivingHourBalanceStatus.ACTIVE:
            raise ValidationError("Saldo godzin jazdy nie jest aktywne.", code="balance_inactive")
        if units > self.available_units:
            raise ValidationError(
                "Saldo godzin jazdy nie wystarcza na zakończenie lekcji.",
                code="balance_insufficient",
            )

        self.used_units += units
        if self.used_units >= self.purchased_units:
            self.status = DrivingHourBalanceStatus.USED_UP
        self.save(update_fields=("used_units", "status", "updated_at"))

    def release_units(self, units) -> None:
        """The reverse of `consume_units`, for a lesson corrected away.

        A balance whose order is no longer `PAID` had its units clamped by the refund unwind, so lowering them here would hand back hours the school was already paid back for, and the order's status is the only reliable signal.
        """
        if units <= 0:
            raise ValidationError(
                "Liczba zwracanych godzin musi być dodatnia.", code="units_not_positive"
            )
        if self.service_order.status != SchoolServiceOrderStatus.PAID:
            raise ValidationError(
                "Nie można zwrócić godzin: pakiet nie jest opłacony (zwrot lub anulowanie).",
                code="package_not_paid",
            )

        self.used_units = max(Decimal("0.00"), self.used_units - units)
        if (
            self.status == DrivingHourBalanceStatus.USED_UP
            and self.used_units < self.purchased_units
        ):
            self.status = DrivingHourBalanceStatus.ACTIVE
        self.save(update_fields=("used_units", "status", "updated_at"))
