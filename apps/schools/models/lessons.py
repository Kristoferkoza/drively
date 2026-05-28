import uuid

from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone

from .choices import DrivingLessonStatus


class DrivingLesson(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    enrollment = models.ForeignKey(
        "schools.CourseEnrollment",
        related_name="driving_lessons",
        on_delete=models.CASCADE,
    )
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="driving_lessons",
        on_delete=models.CASCADE,
    )
    instructor = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="driving_lessons",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    vehicle = models.ForeignKey(
        "schools.SchoolVehicle",
        related_name="driving_lessons",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    category = models.ForeignKey(
        "licensing.LicenseCategory",
        related_name="driving_lessons",
        on_delete=models.PROTECT,
    )
    status = models.CharField(
        max_length=20,
        choices=DrivingLessonStatus.choices,
        default=DrivingLessonStatus.SCHEDULED,
    )
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()
    practice_units = models.PositiveSmallIntegerField(
        default=1,
        validators=[MinValueValidator(1), MaxValueValidator(10)],
    )
    cancellation_reason = models.CharField(max_length=255, blank=True)
    cancelled_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="cancelled_driving_lessons",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    cancelled_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    rescheduled_from = models.ForeignKey(
        "self",
        related_name="rescheduled_lessons",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("starts_at", "id")
        constraints = [
            models.CheckConstraint(
                condition=models.Q(ends_at__gt=models.F("starts_at")),
                name="driving_lesson_end_after_start",
            ),
        ]
        indexes = [
            models.Index(fields=("enrollment", "status")),
            models.Index(fields=("school", "status", "starts_at")),
            models.Index(fields=("instructor", "status", "starts_at")),
            models.Index(fields=("vehicle", "starts_at")),
        ]

    def __str__(self) -> str:
        return f"{self.school} - {self.starts_at:%Y-%m-%d %H:%M} ({self.status})"

    def complete(self) -> bool:
        if self.status != DrivingLessonStatus.SCHEDULED:
            return False

        now = timezone.now()
        self.status = DrivingLessonStatus.COMPLETED
        self.completed_at = now
        self.save(update_fields=["status", "completed_at", "updated_at"])

        enrollment = self.enrollment
        enrollment.practice_done = min(
            enrollment.practice_required,
            enrollment.practice_done + self.practice_units,
        )
        enrollment.last_lesson_at = self.starts_at
        next_lesson = (
            enrollment.driving_lessons.filter(
                status=DrivingLessonStatus.SCHEDULED,
                starts_at__gt=now,
            )
            .order_by("starts_at")
            .first()
        )
        enrollment.next_lesson_at = next_lesson.starts_at if next_lesson else None
        enrollment.save(
            update_fields=[
                "practice_done",
                "last_lesson_at",
                "next_lesson_at",
                "updated_at",
            ]
        )
        return True
