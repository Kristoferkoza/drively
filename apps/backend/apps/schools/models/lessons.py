from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone

from apps.common.models import TimeStampedModel, UuidModel

from .choices import DrivingLessonStatus, DrivingLessonTopic
from .driving_hour_balances import DrivingHourBalance
from .enrollments import CourseEnrollment


def find_active_enrollment_for_balance(balance, *, at):
    """The enrollment a package-hour lesson's practice time belongs to.

    A package carries no course, so its hours count towards whichever enrollment was open in the same category and school, and no match means the lesson moves nobody's counter.
    """
    if not balance.category_id:
        return None
    return (
        CourseEnrollment.objects.filter(
            user_id=balance.user_id,
            school_id=balance.school_id,
            category=balance.category.code,
            closed_at__isnull=True,
            started_at__lte=at,
        )
        .order_by("-started_at")
        .first()
    )


class DrivingLesson(UuidModel, TimeStampedModel):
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
    # Denormalized branch scope: a lesson belongs to exactly one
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
    # Set once at creation by the backdating service rather than derived from
    # `created_at` against `starts_at`, which would catch an ordinary lesson
    # entered late and name nobody accountable for it.
    scheduled_backdated_at = models.DateTimeField(null=True, blank=True)
    scheduled_backdated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="scheduled_backdated_driving_lessons",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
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
        # The id column is always readable and the row it points at is not, so
        # "there is a student" and "I may read the student" differ: a join
        # outside the scope yields None.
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
            balance = DrivingHourBalance.objects.select_for_update().get(
                pk=self.driving_hour_balance_id,
            )
            if balance.available_units < self.practice_units:
                raise ValidationError(
                    "Saldo godzin jazdy nie wystarcza na zakończenie lekcji.",
                    code="balance_insufficient",
                )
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

        enrollment = self.get_credited_enrollment()
        if enrollment is not None:
            self.update_enrollment_progress(now, enrollment=enrollment)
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

        enrollment = self.enrollment
        if enrollment is not None:
            enrollment.next_lesson_at = enrollment.get_next_lesson_at(timezone.now())
            enrollment.save(update_fields=["next_lesson_at", "updated_at"])
        return True

    def cancel(self, *, reason, cancelled_by=None, hours_forfeited=False):
        self.status = DrivingLessonStatus.CANCELLED
        self.cancellation_reason = reason
        self.cancelled_by = cancelled_by
        self.cancelled_at = timezone.now()
        self.hours_forfeited = hours_forfeited
        self.save(
            update_fields=[
                "status",
                "cancellation_reason",
                "cancelled_by",
                "cancelled_at",
                "hours_forfeited",
                "updated_at",
            ]
        )

    def get_credited_enrollment(self):
        if self.enrollment_id:
            return self.enrollment
        if self.driving_hour_balance_id:
            return find_active_enrollment_for_balance(self.driving_hour_balance, at=self.starts_at)
        return None

    def update_enrollment_progress(self, now, *, enrollment):
        """Credit this lesson's practice time to `enrollment`.

        Uncapped by `practice_required`, because the surplus above the plan has to stay visible rather than disappear.
        """
        enrollment.practice_done = enrollment.practice_done + self.practice_units
        enrollment.last_lesson_at = self.starts_at
        enrollment.next_lesson_at = enrollment.get_next_lesson_at(now)
        enrollment.save(
            update_fields=[
                "practice_done",
                "last_lesson_at",
                "next_lesson_at",
                "updated_at",
            ]
        )

    def correct_completed_status(self, status, *, corrected_by, note, entry_units):
        """Turn a completed lesson into a cancellation or a no-show, handing back what `complete()` credited, locked.

        The course gets back `entry_units`, what the entry holds now, because approved corrections moved the counter by their deltas since `complete()` credited the lesson's units; the floor at zero guards a correction arriving after another write.
        ponytail: a balance-sourced lesson may also have credited a matched enrolment, and only the balance half is released here.
        """
        if self.driving_hour_balance_id:
            # The balance alone, in the refund unwind's order, and no joined order: a join is a
            # snapshot from before the wait, and release_units must see a refund committed during it.
            balance = DrivingHourBalance.objects.select_for_update(of=("self",)).get(
                pk=self.driving_hour_balance_id
            )
            balance.release_units(self.practice_units)
        elif self.enrollment_id:
            # A freshly locked row, not the `select_related` cache, so the release
            # saves under this transaction's lock rather than a read from before it.
            enrollment = CourseEnrollment.objects.select_for_update(of=("self",)).get(
                pk=self.enrollment_id,
            )
            enrollment.practice_done = max(Decimal("0.00"), enrollment.practice_done - entry_units)
            enrollment.save(update_fields=["practice_done", "updated_at"])
            self.enrollment = enrollment

        now = timezone.now()
        self.status = status
        self.completed_by = None
        self.completion_note = ""
        self.completed_at = None
        self.hours_forfeited = False
        if status == DrivingLessonStatus.CANCELLED:
            self.cancellation_reason = note
            self.cancelled_by = corrected_by
            self.cancelled_at = now
        else:
            self.no_show_note = note
            self.no_show_marked_by = corrected_by
            self.no_show_marked_at = now
        self.save(
            update_fields=[
                "status",
                "completed_by",
                "completion_note",
                "completed_at",
                "hours_forfeited",
                "cancellation_reason",
                "cancelled_by",
                "cancelled_at",
                "no_show_note",
                "no_show_marked_by",
                "no_show_marked_at",
                "updated_at",
            ]
        )
