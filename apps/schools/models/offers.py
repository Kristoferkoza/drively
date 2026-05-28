import uuid

from django.db import models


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


class SchoolCourseExtra(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    course_offer = models.ForeignKey(
        "schools.SchoolCourseOffer",
        related_name="extras",
        on_delete=models.CASCADE,
    )
    name = models.CharField(max_length=120)
    description = models.CharField(max_length=255, blank=True)
    price = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("name",)

    def __str__(self) -> str:
        return f"{self.name} ({self.course_offer})"
