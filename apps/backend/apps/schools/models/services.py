import uuid
from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone

from ..service_pricing import normalize_school_service_discount_rules
from .choices import (
    DrivingHourBalanceStatus,
    SchoolServiceFulfillmentType,
    SchoolServiceOrderFulfillmentStatus,
    SchoolServiceOrderStatus,
    SchoolServicePurchaseContext,
    SchoolServiceType,
)


class SchoolService(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="services",
        on_delete=models.CASCADE,
    )
    categories = models.ManyToManyField(
        "licensing.LicenseCategory",
        related_name="school_services",
        blank=True,
    )
    name = models.CharField(max_length=160)
    description = models.CharField(max_length=500, blank=True)
    service_type = models.CharField(
        max_length=40,
        choices=SchoolServiceType.choices,
        default=SchoolServiceType.OTHER,
    )
    fulfillment_type = models.CharField(
        max_length=40,
        choices=SchoolServiceFulfillmentType.choices,
        default=SchoolServiceFulfillmentType.MANUAL_FULFILLMENT,
    )
    course_addon_price = models.PositiveIntegerField(default=0)
    standalone_price = models.PositiveIntegerField(default=0)
    unit_label = models.CharField(max_length=32, default="szt.")
    min_quantity = models.PositiveSmallIntegerField(
        default=1,
        validators=[MinValueValidator(1), MaxValueValidator(100)],
    )
    max_quantity = models.PositiveSmallIntegerField(
        default=1,
        validators=[MinValueValidator(1), MaxValueValidator(100)],
    )
    course_addon_discount_rules = models.JSONField(default=list, blank=True)
    standalone_discount_rules = models.JSONField(default=list, blank=True)
    available_as_course_addon = models.BooleanField(default=False)
    available_standalone = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    sort_order = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("school__name", "sort_order", "name")
        constraints = [
            models.UniqueConstraint(
                fields=("school", "name"),
                name="uniq_school_service_name",
            ),
        ]
        indexes = [
            models.Index(fields=("uuid",), name="school_service_uuid_idx"),
            models.Index(
                fields=("school", "is_active"),
                name="school_service_active_idx",
            ),
            models.Index(
                fields=("service_type", "is_active"),
                name="school_service_type_idx",
            ),
            models.Index(
                fields=("available_as_course_addon", "available_standalone"),
                name="service_visibility_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.name} ({self.school.name})"

    def clean(self) -> None:
        super().clean()
        errors = {}
        if self.max_quantity < self.min_quantity:
            errors["max_quantity"] = "Maksymalna ilość nie może być mniejsza od minimalnej."
        if not self.available_as_course_addon and not self.available_standalone:
            errors["__all__"] = (
                "Usługa musi być dostępna jako dodatek do kursu albo jako osobny zakup."
            )
        if self.course_addon_price < 0:
            errors["course_addon_price"] = "Cena dodatku do kursu nie może być ujemna."
        if self.available_standalone and self.standalone_price <= 0:
            errors["standalone_price"] = (
                "Cena osobnego zakupu musi być dodatnia dla aktywnego kontekstu sprzedaży."
            )

        addon_rules, addon_rules_error = normalize_school_service_discount_rules(
            self.course_addon_discount_rules or [],
            self.max_quantity,
        )
        if addon_rules_error:
            errors["course_addon_discount_rules"] = addon_rules_error
        else:
            self.course_addon_discount_rules = addon_rules

        standalone_rules, standalone_rules_error = normalize_school_service_discount_rules(
            self.standalone_discount_rules or [],
            self.max_quantity,
        )
        if standalone_rules_error:
            errors["standalone_discount_rules"] = standalone_rules_error
        else:
            self.standalone_discount_rules = standalone_rules

        if errors:
            raise ValidationError(errors)

    def uses_student_standalone_pricing(self) -> bool:
        return self.available_as_course_addon and self.course_addon_price > 0

    def get_base_price_for_context(
        self,
        purchase_context: SchoolServicePurchaseContext | str,
        *,
        has_school_course: bool = False,
    ) -> int:
        context = (
            purchase_context.value if hasattr(purchase_context, "value") else str(purchase_context)
        )
        if context == SchoolServicePurchaseContext.COURSE_ADDON:
            return self.course_addon_price
        if has_school_course and self.uses_student_standalone_pricing():
            return self.course_addon_price
        return self.standalone_price

    def get_discount_rules_for_context(
        self,
        purchase_context: SchoolServicePurchaseContext | str,
        *,
        has_school_course: bool = False,
    ) -> list[dict]:
        context = (
            purchase_context.value if hasattr(purchase_context, "value") else str(purchase_context)
        )
        if context == SchoolServicePurchaseContext.COURSE_ADDON:
            return self.course_addon_discount_rules or []
        if has_school_course and self.uses_student_standalone_pricing():
            return self.course_addon_discount_rules or []
        return self.standalone_discount_rules or []

    def get_unit_price_for_quantity(
        self,
        quantity: int,
        *,
        purchase_context: SchoolServicePurchaseContext | str,
        has_school_course: bool = False,
    ) -> int:
        unit_price = self.get_base_price_for_context(
            purchase_context,
            has_school_course=has_school_course,
        )
        for rule in sorted(
            self.get_discount_rules_for_context(
                purchase_context,
                has_school_course=has_school_course,
            ),
            key=lambda item: int(item.get("minQuantity", 0)),
        ):
            min_quantity = int(rule.get("minQuantity", 0))
            if quantity >= min_quantity:
                unit_price = int(rule["unitPrice"])
        return unit_price

    def calculate_total_price(
        self,
        quantity: int,
        *,
        purchase_context: SchoolServicePurchaseContext | str,
        has_school_course: bool = False,
    ) -> int:
        return (
            self.get_unit_price_for_quantity(
                quantity,
                purchase_context=purchase_context,
                has_school_course=has_school_course,
            )
            * quantity
        )


class SchoolServiceOrder(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="school_service_orders",
        on_delete=models.CASCADE,
    )
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="service_orders",
        on_delete=models.CASCADE,
    )
    # QA-28: empty for an order a learner placed; empty means visible to the
    # whole school, see `apply_branch_scope_or_unfiled`.
    branch = models.ForeignKey(
        "schools.Branch",
        related_name="service_orders",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    service = models.ForeignKey(
        "schools.SchoolService",
        related_name="orders",
        on_delete=models.PROTECT,
    )
    checkout_session = models.ForeignKey(
        "payments.PaymentCheckoutSession",
        related_name="school_service_orders",
        on_delete=models.PROTECT,
    )
    status = models.CharField(
        max_length=20,
        choices=SchoolServiceOrderStatus.choices,
        default=SchoolServiceOrderStatus.PAID,
    )
    fulfillment_status = models.CharField(
        max_length=20,
        choices=SchoolServiceOrderFulfillmentStatus.choices,
        default=SchoolServiceOrderFulfillmentStatus.PENDING,
    )
    service_type = models.CharField(max_length=40, choices=SchoolServiceType.choices)
    fulfillment_type = models.CharField(
        max_length=40,
        choices=SchoolServiceFulfillmentType.choices,
    )
    quantity = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(100)],
    )
    unit_label = models.CharField(max_length=32, default="szt.")
    unit_price = models.PositiveIntegerField(default=0)
    total_amount = models.PositiveIntegerField(default=0)
    source_label = models.CharField(max_length=180, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    fulfilled_at = models.DateTimeField(null=True, blank=True)
    fulfillment_note = models.CharField(max_length=1000, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-paid_at", "-created_at")
        indexes = [
            models.Index(
                fields=("user", "status", "created_at"),
                name="service_order_user_status_idx",
            ),
            models.Index(
                fields=("school", "status", "created_at"),
                name="service_order_school_idx",
            ),
            models.Index(
                fields=("service", "status"),
                name="service_order_service_idx",
            ),
            models.Index(
                fields=("fulfillment_type", "status"),
                name="service_order_fulfill_idx",
            ),
            models.Index(
                fields=("school", "fulfillment_status"),
                name="svc_order_fulfill_status_idx",
            ),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=("checkout_session", "service"),
                name="svc_order_checkout_svc_uniq",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.source_label or self.service.name} - {self.status}"

    def mark_fulfillment_status(
        self,
        fulfillment_status: SchoolServiceOrderFulfillmentStatus | str,
        *,
        note: str | None = None,
    ) -> None:
        status_value = (
            fulfillment_status.value
            if hasattr(fulfillment_status, "value")
            else str(fulfillment_status)
        )
        self.fulfillment_status = status_value
        if note is not None:
            self.fulfillment_note = note.strip()
        self.fulfilled_at = (
            timezone.now()
            if status_value == SchoolServiceOrderFulfillmentStatus.COMPLETED
            else None
        )
        self.save(
            update_fields=(
                "fulfillment_status",
                "fulfillment_note",
                "fulfilled_at",
                "updated_at",
            )
        )


class DrivingHourBalance(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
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
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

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
            raise ValidationError("Liczba wykorzystywanych godzin musi być dodatnia.")
        if self.status != DrivingHourBalanceStatus.ACTIVE:
            raise ValidationError("Saldo godzin jazdy nie jest aktywne.")
        if units > self.available_units:
            raise ValidationError("Saldo godzin jazdy nie wystarcza na zakończenie lekcji.")

        self.used_units += units
        if self.used_units >= self.purchased_units:
            self.status = DrivingHourBalanceStatus.USED_UP
        self.save(update_fields=("used_units", "status", "updated_at"))

    def release_units(self, units) -> None:
        """Reverse of `consume_units` (QA-WEB-019): a lesson that consumed
        hours from this balance is corrected away from completed.

        A balance whose order is not `PAID` any more (refunded or cancelled)
        had its `purchased_units` clamped to `used_units` by a refund unwind
        (`services/payments.py`), so lowering `used_units` here would hand
        back hours the school was already paid back for. That balance is not
        this correction's to touch, regardless of its own `status` field: a
        fully-consumed balance is `USED_UP`, not `CANCELLED`, at the moment
        the refund unwind runs, so the order's own status is the only
        reliable signal.
        """
        if units <= 0:
            raise ValidationError("Liczba zwracanych godzin musi być dodatnia.")
        if self.service_order.status != SchoolServiceOrderStatus.PAID:
            raise ValidationError(
                "Nie można zwrócić godzin: pakiet nie jest opłacony (zwrot lub anulowanie)."
            )

        self.used_units = max(Decimal("0.00"), self.used_units - units)
        if (
            self.status == DrivingHourBalanceStatus.USED_UP
            and self.used_units < self.purchased_units
        ):
            self.status = DrivingHourBalanceStatus.ACTIVE
        self.save(update_fields=("used_units", "status", "updated_at"))
