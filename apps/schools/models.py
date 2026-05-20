import uuid

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class CourseEnrollmentStatus(models.TextChoices):
    ACTIVE = "ACTIVE", "Aktywny"
    SUSPENDED = "SUSPENDED", "Zawieszony"
    INACTIVE = "INACTIVE", "Zakończony"


class DrivingSchool(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    name = models.CharField(max_length=255)
    city = models.CharField(max_length=120)
    street = models.CharField(max_length=255, blank=True)
    postal_code = models.CharField(max_length=16, blank=True)
    phone = models.CharField(max_length=32, blank=True)
    email = models.EmailField(blank=True)
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("name", "city")
        indexes = [
            models.Index(fields=("uuid",)),
            models.Index(fields=("is_active", "city")),
        ]

    def __str__(self) -> str:
        return f"{self.name} ({self.city})"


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
