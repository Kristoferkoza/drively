import uuid

from django.db import models
from django.db.models import Q

from .choices import (
    CourseOfferPriceSource,
    CourseOfferScopeItem,
    CourseOfferVariantType,
    CourseTheoryMode,
)


class SchoolCourseOffer(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="course_offers",
        on_delete=models.CASCADE,
    )
    category = models.ForeignKey(
        "licensing.LicenseCategory",
        related_name="school_course_offers",
        on_delete=models.PROTECT,
    )
    name = models.CharField(max_length=255, blank=True)
    base_price = models.PositiveIntegerField(default=0)
    theory_hours = models.PositiveSmallIntegerField(default=30)
    practice_hours = models.PositiveSmallIntegerField(default=30)
    installments_available = models.BooleanField(default=True)
    is_active = models.BooleanField(default=True)
    accepts_enrollments = models.BooleanField(default=True)

    # L26-SUPPLY-03. Verification is Drively's, not the school's: a self-declared
    # "verified" badge says only that somebody clicked it. Editing any compared
    # field clears both columns, because otherwise "verified" degrades into "was
    # true once".
    verified_at = models.DateTimeField(null=True, blank=True)
    verified_by = models.ForeignKey(
        "users.User",
        related_name="verified_course_offers",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    price_source = models.CharField(
        max_length=32,
        choices=CourseOfferPriceSource.choices,
        blank=True,
        default="",
    )
    # The one availability fact an offer can state and somebody can check. The
    # nearest free lesson slot is a different question and belongs to L26-DISC-02.
    next_course_start = models.DateField(null=True, blank=True)

    # L26-MKT-04. How many learners this offer takes. NULL is "the school never
    # said", not "unlimited": a default number would invent a limit nobody set,
    # and a zero would close every offer that exists today. A seat is held by a
    # course that has not ended - the checkout charges before it enrolls, so a
    # seat is always paid for, which is the whole of "no money, no reservation".
    seat_capacity = models.PositiveSmallIntegerField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("school__name", "category__display_order", "base_price")
        constraints = [
            models.UniqueConstraint(
                fields=("school", "category"),
                name="unique_school_course_offer_category",
            )
        ]
        indexes = [
            models.Index(fields=("uuid",)),
            models.Index(fields=("is_active", "accepts_enrollments")),
        ]

    def __str__(self) -> str:
        return f"{self.school.name} - kat. {self.category.code}"

    @property
    def display_name(self) -> str:
        return self.name or f"Kurs kategorii {self.category.code}"

    @property
    def is_verified(self) -> bool:
        return self.verified_at is not None


class SchoolCourseOfferScope(models.Model):
    """One answered question about what the course price covers.

    A row exists only when the school actually answered. Absence means "nobody
    said", which is exactly the state the discovery spec forbids comparing as if
    it were a "no" - so the comparison reads rows, never the lack of them.
    """

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    course_offer = models.ForeignKey(
        SchoolCourseOffer,
        related_name="scope_items",
        on_delete=models.CASCADE,
    )
    item = models.CharField(max_length=32, choices=CourseOfferScopeItem.choices)
    is_included = models.BooleanField()
    note = models.CharField(max_length=255, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("course_offer", "item")
        constraints = [
            models.UniqueConstraint(
                fields=("course_offer", "item"),
                name="unique_course_offer_scope_item",
            )
        ]

    def __str__(self) -> str:
        state = "w cenie" if self.is_included else "poza ceną"
        return f"{self.get_item_display()} ({state})"


class SchoolCourseTheoryOption(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    course_offer = models.ForeignKey(
        "schools.SchoolCourseOffer",
        related_name="theory_options",
        on_delete=models.CASCADE,
    )
    mode = models.CharField(
        max_length=16,
        choices=CourseTheoryMode.choices,
        default=CourseTheoryMode.ONLINE,
    )
    name = models.CharField(max_length=120)
    description = models.CharField(max_length=255, blank=True)
    price_delta = models.IntegerField(default=0)
    sort_order = models.PositiveSmallIntegerField(default=0)
    is_default = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("course_offer__category__display_order", "sort_order", "name")
        constraints = [
            models.UniqueConstraint(
                fields=("course_offer", "mode"),
                name="uniq_course_theory_option_mode",
            ),
            models.UniqueConstraint(
                fields=("course_offer",),
                condition=Q(is_default=True),
                name="uniq_default_course_theory_option",
            ),
        ]
        indexes = [
            models.Index(
                fields=("course_offer", "mode"),
                name="course_theory_mode_idx",
            ),
            models.Index(
                fields=("is_active",),
                name="course_theory_active_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.course_offer.display_name} · {self.name}"


class SchoolCourseVariant(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    course_offer = models.ForeignKey(
        "schools.SchoolCourseOffer",
        related_name="variants",
        on_delete=models.CASCADE,
    )
    variant_type = models.CharField(
        max_length=32,
        choices=CourseOfferVariantType.choices,
        default=CourseOfferVariantType.STANDARD,
    )
    name = models.CharField(max_length=120)
    description = models.CharField(max_length=255, blank=True)
    price = models.PositiveIntegerField(default=0)
    theory_hours = models.PositiveSmallIntegerField(default=30)
    practice_hours = models.PositiveSmallIntegerField(default=30)
    sort_order = models.PositiveSmallIntegerField(default=0)
    is_default = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    accepts_enrollments = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = (
            "course_offer__category__display_order",
            "sort_order",
            "price",
            "name",
        )
        constraints = [
            models.UniqueConstraint(
                fields=("course_offer", "name"),
                name="uniq_course_variant_name",
            ),
            models.UniqueConstraint(
                fields=("course_offer",),
                condition=Q(is_default=True),
                name="uniq_default_course_variant",
            ),
        ]
        indexes = [
            models.Index(
                fields=("course_offer", "variant_type"),
                name="course_variant_type_idx",
            ),
            models.Index(
                fields=("is_active", "accepts_enrollments"),
                name="course_variant_public_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.course_offer.display_name} · {self.name}"
