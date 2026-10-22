from django.conf import settings
from django.core.exceptions import NON_FIELD_ERRORS, ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone

from apps.common.models import TimeStampedModel, UuidModel

from ..service_pricing import normalize_school_service_discount_rules
from .choices import (
    SchoolServiceFulfillmentType,
    SchoolServiceOrderFulfillmentStatus,
    SchoolServiceOrderStatus,
    SchoolServicePurchaseContext,
    SchoolServiceType,
)


class SchoolService(UuidModel, TimeStampedModel):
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
        # Each code is the one the panel's write endpoint answers with.
        errors = {}
        if self.max_quantity < self.min_quantity:
            errors["max_quantity"] = ValidationError(
                "Maksymalna ilość nie może być mniejsza od minimalnej.",
                code="max_below_min_quantity",
            )
        if not self.available_as_course_addon and not self.available_standalone:
            errors[NON_FIELD_ERRORS] = ValidationError(
                "Usługa musi być dostępna jako dodatek do kursu albo jako osobny zakup.",
                code="purchase_context_required",
            )
        if self.available_standalone and self.standalone_price <= 0:
            errors["standalone_price"] = ValidationError(
                "Cena osobnego zakupu musi być dodatnia dla aktywnego kontekstu sprzedaży.",
                code="price_invalid",
            )

        # A rule list the request sent as `{}` or `0` is refused, not read as empty.
        for field in ("course_addon_discount_rules", "standalone_discount_rules"):
            rules, error = normalize_school_service_discount_rules(
                getattr(self, field), self.max_quantity
            )
            if error:
                errors[field] = ValidationError(error, code="service_field_invalid")
            else:
                setattr(self, field, rules)

        if errors:
            raise ValidationError(errors, code="service_invalid")

    def applies_student_pricing(
        self,
        purchase_context: SchoolServicePurchaseContext | str,
        *,
        has_school_course: bool = False,
    ) -> bool:
        """A standalone purchase by someone already training here, priced as the course add-on."""
        return (
            purchase_context == SchoolServicePurchaseContext.STANDALONE
            and has_school_course
            and self.available_as_course_addon
            and self.course_addon_price > 0
        )

    def _addon_pricing_applies(
        self, purchase_context: SchoolServicePurchaseContext | str, has_school_course: bool
    ) -> bool:
        return purchase_context == SchoolServicePurchaseContext.COURSE_ADDON or (
            self.applies_student_pricing(purchase_context, has_school_course=has_school_course)
        )

    def get_base_price_for_context(
        self,
        purchase_context: SchoolServicePurchaseContext | str,
        *,
        has_school_course: bool = False,
    ) -> int:
        if self._addon_pricing_applies(purchase_context, has_school_course):
            return self.course_addon_price
        return self.standalone_price

    def get_discount_rules_for_context(
        self,
        purchase_context: SchoolServicePurchaseContext | str,
        *,
        has_school_course: bool = False,
    ) -> list[dict]:
        if self._addon_pricing_applies(purchase_context, has_school_course):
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


class SchoolServiceOrder(UuidModel, TimeStampedModel):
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
    # empty for an order a learner placed; empty means visible to the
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
