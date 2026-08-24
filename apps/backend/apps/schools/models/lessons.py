import uuid
from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone

from .choices import DrivingLessonStatus, DrivingLessonTopic


class DrivingLesson(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    enrollment = models.ForeignKey(
        "schools.CourseEnrollment",
        related_name="driving_lessons",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
    )
    driving_hour_balance = models.ForeignKey(
        "schools.DrivingHourBalance",
        related_name="driving_lessons",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
    )
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="driving_lessons",
        on_delete=models.CASCADE,
    )
    # Denormalized branch scope (IDENT-02): a lesson belongs to exactly one
    # branch. Nullable during rollout; PROTECT keeps a referenced branch alive.
    branch = models.ForeignKey(
        "schools.Branch",
        related_name="driving_lessons",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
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
    practice_units = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=Decimal("1.00"),
        validators=[
            MinValueValidator(Decimal("0.25")),
            MaxValueValidator(Decimal("10.00")),
        ],
    )
    topic = models.CharField(
        max_length=32,
        choices=DrivingLessonTopic.choices,
        default=DrivingLessonTopic.GENERAL,
    )
    start_location = models.CharField(max_length=255, blank=True)
    start_location_note = models.TextField(blank=True)
    cancellation_reason = models.CharField(max_length=255, blank=True)
    cancelled_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="cancelled_driving_lessons",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    cancelled_at = models.DateTimeField(null=True, blank=True)
    completion_note = models.TextField(blank=True)
    completed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="completed_driving_lessons",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    completed_at = models.DateTimeField(null=True, blank=True)

    no_show_note = models.TextField(blank=True)
    no_show_marked_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="no_show_driving_lessons",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    no_show_marked_at = models.DateTimeField(null=True, blank=True)
    rescheduled_from = models.ForeignKey(
        "self",
        related_name="rescheduled_lessons",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    booked_slot = models.ForeignKey(
        "schools.InstructorBookableLessonSlot",
        related_name="booked_lessons",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    # Cancellation by a student after the school's policy window: the hours count
    # as forfeited for billing (like a no-show), but do not reduce the bookable
    # pool - the student must still be able to drive the course's required hours.
    hours_forfeited = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("starts_at", "id")
        constraints = [
            models.CheckConstraint(
                condition=models.Q(ends_at__gt=models.F("starts_at")),
                name="driving_lesson_end_after_start",
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(enrollment__isnull=False, driving_hour_balance__isnull=True)
                    | models.Q(enrollment__isnull=True, driving_hour_balance__isnull=False)
                ),
                name="driving_lesson_single_source",
            ),
        ]
        indexes = [
            models.Index(fields=("enrollment", "status")),
            models.Index(
                fields=("driving_hour_balance", "status"),
                name="driving_lesson_balance_idx",
            ),
            models.Index(fields=("school", "status", "starts_at")),
            models.Index(fields=("instructor", "status", "starts_at")),
            models.Index(fields=("vehicle", "starts_at")),
        ]

    def __str__(self) -> str:
        return f"{self.school} - {self.starts_at:%Y-%m-%d %H:%M} ({self.status})"

    @property
    def source_type(self) -> str:
        if self.driving_hour_balance_id:
            return "driving_hour_balance"
        return "course_enrollment"

    def get_student(self):
        # The id column is on this row and always readable; the row it points at
        # is not, because enrollments carry a tenant policy. A select_related
        # join to a row outside the scope yields None, so "there is a student"
        # and "I may read the student" are two different questions here
        # (L26-SEC-09).
        if self.enrollment_id:
            return self.enrollment.user if self.enrollment else None
        if self.driving_hour_balance_id:
            return self.driving_hour_balance.user if self.driving_hour_balance else None
        return None

    def complete(self, *, completed_by=None, completion_note="") -> bool:
        if self.status != DrivingLessonStatus.SCHEDULED:
            return False

        now = timezone.now()
        if self.driving_hour_balance_id:
            balance = self.driving_hour_balance.__class__.objects.select_for_update().get(
                pk=self.driving_hour_balance_id,
            )
            if balance.available_units < self.practice_units:
                raise ValidationError("Saldo godzin jazdy nie wystarcza na zakończenie lekcji.")
            balance.consume_units(self.practice_units)
            self.driving_hour_balance = balance

        self.status = DrivingLessonStatus.COMPLETED
        self.completed_by = completed_by
        self.completion_note = completion_note.strip()
        self.completed_at = now
        self.save(
            update_fields=[
                "status",
                "completion_note",
                "completed_by",
                "completed_at",
                "updated_at",
            ]
        )

        if self.enrollment_id:
            self.update_enrollment_progress(now)
        return True

    def mark_no_show(self, *, marked_by=None, note="") -> bool:
        if self.status != DrivingLessonStatus.SCHEDULED:
            return False

        self.status = DrivingLessonStatus.NO_SHOW
        self.no_show_marked_by = marked_by
        self.no_show_note = note.strip()
        self.no_show_marked_at = timezone.now()
        self.save(
            update_fields=[
                "status",
                "no_show_note",
                "no_show_marked_by",
                "no_show_marked_at",
                "updated_at",
            ]
        )

        if self.enrollment_id:
            self.update_next_lesson_after_non_completed_change()
        return True

    def update_next_lesson_after_non_completed_change(self):
        enrollment = self.enrollment
        next_lesson = (
            enrollment.driving_lessons.filter(
                status=DrivingLessonStatus.SCHEDULED,
                starts_at__gt=timezone.now(),
            )
            .order_by("starts_at")
            .first()
        )
        enrollment.next_lesson_at = next_lesson.starts_at if next_lesson else None
        enrollment.save(update_fields=["next_lesson_at", "updated_at"])

    def update_enrollment_progress(self, now):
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

    def release_enrollment_progress(self):
        """Reverse of `update_enrollment_progress` (QA-WEB-019): a lesson
        that credited this enrollment is corrected away from completed.

        `update_enrollment_progress` clamps `practice_done` to
        `practice_required`, so a lesson completed while already at the
        ceiling credited less than its own `practice_units` - the exact
        delta it added is not recoverable from `practice_done` alone.
        Subtracting the full `practice_units` and flooring at zero can
        therefore hand back slightly more than this lesson actually
        credited; the error is bounded and always in the student's favor,
        never negative. `last_lesson_at`/`next_lesson_at` are left alone:
        this lesson was never a `SCHEDULED` candidate for either, so a
        correction away from completed does not change what they should be.
        """
        enrollment = self.enrollment
        enrollment.practice_done = max(
            Decimal("0.00"),
            enrollment.practice_done - self.practice_units,
        )
        enrollment.save(update_fields=["practice_done", "updated_at"])
