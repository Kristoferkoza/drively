import uuid

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class CourseEnrollmentStatus(models.TextChoices):
    ACTIVE = "ACTIVE", "Aktywny"
    SUSPENDED = "SUSPENDED", "Zawieszony"
    INACTIVE = "INACTIVE", "Zakończony"


class CoursePaymentStatus(models.TextChoices):
    SUCCEEDED = "SUCCEEDED", "Opłacona"
    FAILED = "FAILED", "Odrzucona"


class DrivingSchool(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    name = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255, blank=True)
    description = models.TextField(blank=True)
    city = models.CharField(max_length=120)
    street = models.CharField(max_length=255, blank=True)
    postal_code = models.CharField(max_length=16, blank=True)
    phone = models.CharField(max_length=32, blank=True)
    email = models.EmailField(blank=True)
    website = models.URLField(blank=True)
    image_url = models.URLField(blank=True)
    opening_hours = models.CharField(max_length=255, blank=True)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    review_count = models.PositiveIntegerField(default=0)
    pass_rate = models.PositiveSmallIntegerField(default=0)

    registry_number = models.CharField(max_length=120, blank=True)
    registry_authority = models.CharField(max_length=255, blank=True)
    registry_verified_at = models.DateTimeField(null=True, blank=True)
    is_registry_verified = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("name", "city")
        indexes = [
            models.Index(fields=("uuid",)),
            models.Index(fields=("is_active", "city")),
            models.Index(fields=("is_active", "is_registry_verified")),
        ]

    def __str__(self) -> str:
        return f"{self.name} ({self.city})"

    @property
    def address(self) -> str:
        return ", ".join(part for part in [self.street, self.postal_code] if part)


class SchoolCourseOffer(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        DrivingSchool,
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
        SchoolCourseOffer,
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


class SchoolInstructor(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        DrivingSchool,
        related_name="instructors",
        on_delete=models.CASCADE,
    )
    name = models.CharField(max_length=255)
    avatar_url = models.URLField(blank=True)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    experience_years = models.PositiveSmallIntegerField(default=0)
    categories = models.JSONField(default=list, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("name",)

    def __str__(self) -> str:
        return f"{self.name} @ {self.school.name}"


class SchoolVehicle(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        DrivingSchool,
        related_name="vehicles",
        on_delete=models.CASCADE,
    )
    brand = models.CharField(max_length=120)
    model = models.CharField(max_length=120)
    year = models.PositiveSmallIntegerField()
    license_category = models.ForeignKey(
        "licensing.LicenseCategory",
        related_name="school_vehicles",
        on_delete=models.PROTECT,
    )
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("license_category__display_order", "brand", "model")

    def __str__(self) -> str:
        return f"{self.brand} {self.model} ({self.license_category.code})"


class SchoolReview(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        DrivingSchool,
        related_name="reviews",
        on_delete=models.CASCADE,
    )
    author_name = models.CharField(max_length=255)
    author_avatar_url = models.URLField(blank=True)
    category = models.ForeignKey(
        "licensing.LicenseCategory",
        related_name="school_reviews",
        on_delete=models.PROTECT,
    )
    rating = models.PositiveSmallIntegerField(
        default=5,
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )
    date = models.DateField()
    comment = models.TextField(blank=True)
    is_public = models.BooleanField(default=True)

    class Meta:
        ordering = ("-date", "-id")

    def __str__(self) -> str:
        return f"{self.author_name} - {self.school.name} ({self.rating})"


class SchoolStaffMembership(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="school_staff_memberships",
        on_delete=models.CASCADE,
    )
    school = models.ForeignKey(
        DrivingSchool,
        related_name="staff_memberships",
        on_delete=models.CASCADE,
    )
    position = models.CharField(max_length=120, blank=True)
    categories = models.JSONField(default=list, blank=True)
    permissions = models.JSONField(default=dict, blank=True)
    active_students_count = models.PositiveIntegerField(default=0)
    next_lesson_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("school__name",)
        constraints = [
            models.UniqueConstraint(
                fields=("user", "school"),
                name="unique_school_staff_membership",
            ),
        ]
        indexes = [
            models.Index(fields=("user", "is_active")),
        ]

    def __str__(self) -> str:
        return f"{self.user} @ {self.school}"


class CourseEnrollment(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    course_offer = models.ForeignKey(
        SchoolCourseOffer,
        related_name="course_enrollments",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="course_enrollments",
        on_delete=models.CASCADE,
    )
    school = models.ForeignKey(
        DrivingSchool,
        related_name="course_enrollments",
        on_delete=models.CASCADE,
    )
    category = models.CharField(max_length=16)
    course_label = models.CharField(max_length=120, blank=True)
    status = models.CharField(
        max_length=20,
        choices=CourseEnrollmentStatus.choices,
        default=CourseEnrollmentStatus.ACTIVE,
    )
    instructor_name = models.CharField(max_length=255, blank=True)
    instructor_phone = models.CharField(max_length=32, blank=True)
    selected_extra_uuids = models.JSONField(default=list, blank=True)
    total_price = models.PositiveIntegerField(default=0)
    started_at = models.DateField()
    last_lesson_at = models.DateTimeField(null=True, blank=True)
    next_lesson_at = models.DateTimeField(null=True, blank=True)

    theory_done = models.PositiveSmallIntegerField(default=0)
    theory_required = models.PositiveSmallIntegerField(default=30)
    first_aid_done = models.PositiveSmallIntegerField(default=0)
    first_aid_required = models.PositiveSmallIntegerField(default=6)
    practice_done = models.PositiveSmallIntegerField(default=0)
    practice_required = models.PositiveSmallIntegerField(
        default=30,
        validators=[MinValueValidator(1), MaxValueValidator(100)],
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("status", "-started_at", "-created_at")
        indexes = [
            models.Index(fields=("user", "status")),
            models.Index(fields=("school", "status")),
        ]

    def __str__(self) -> str:
        return f"{self.user} - kat. {self.category} ({self.status})"


class CoursePayment(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="course_payments",
        on_delete=models.CASCADE,
    )
    course_offer = models.ForeignKey(
        SchoolCourseOffer,
        related_name="course_payments",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    enrollment = models.OneToOneField(
        CourseEnrollment,
        related_name="payment",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    amount = models.PositiveIntegerField()
    provider = models.CharField(max_length=32, default="MOCK")
    provider_reference = models.CharField(max_length=64, unique=True)
    status = models.CharField(
        max_length=20,
        choices=CoursePaymentStatus.choices,
        default=CoursePaymentStatus.SUCCEEDED,
    )
    failure_reason = models.CharField(max_length=255, blank=True)
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [
            models.Index(fields=("user", "status")),
            models.Index(fields=("provider_reference",)),
        ]

    def __str__(self) -> str:
        return f"{self.provider_reference} ({self.status})"
