import uuid

from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from .choices import (
    SchoolServiceFulfillmentType,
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
        if self.max_quantity < self.min_quantity:
            raise ValidationError(
                {"max_quantity": "Maksymalna ilość nie może być mniejsza od minimalnej."}
            )
        if not self.available_as_course_addon and not self.available_standalone:
            raise ValidationError(
                "Usługa musi być dostępna jako dodatek do kursu albo jako osobny zakup."
            )

    def get_base_price_for_context(
        self,
        purchase_context: SchoolServicePurchaseContext | str,
        *,
        has_school_course: bool = False,
    ) -> int:
        context = (
            purchase_context.value
            if hasattr(purchase_context, "value")
            else str(purchase_context)
        )
        if context == SchoolServicePurchaseContext.COURSE_ADDON:
            return self.course_addon_price
        if has_school_course and self.available_as_course_addon:
            return self.course_addon_price
        return self.standalone_price

    def get_discount_rules_for_context(
        self,
        purchase_context: SchoolServicePurchaseContext | str,
        *,
        has_school_course: bool = False,
    ) -> list[dict]:
        context = (
            purchase_context.value
            if hasattr(purchase_context, "value")
            else str(purchase_context)
        )
        if context == SchoolServicePurchaseContext.COURSE_ADDON:
            return self.course_addon_discount_rules or []
        if has_school_course and self.available_as_course_addon:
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
