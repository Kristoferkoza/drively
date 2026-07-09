import uuid

from django.db import models

from .choices import AvailabilityWeekday


class InstructorAvailabilitySlot(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="availability_slots",
        on_delete=models.CASCADE,
    )
    instructor = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="availability_slots",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
    )
    weekday = models.PositiveSmallIntegerField(
        choices=AvailabilityWeekday.choices,
        null=True,
        blank=True,
    )
    date = models.DateField(null=True, blank=True)
    starts_at = models.TimeField()
    ends_at = models.TimeField()
    is_available = models.BooleanField(default=True)
    note = models.CharField(max_length=255, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("instructor_id", "date", "weekday", "starts_at")
        constraints = [
            models.CheckConstraint(
                condition=models.Q(ends_at__gt=models.F("starts_at")),
                name="availability_slot_end_after_start",
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(weekday__isnull=False, date__isnull=True)
                    | models.Q(weekday__isnull=True, date__isnull=False)
                ),
                name="availability_slot_weekday_or_date",
            ),
        ]
        indexes = [
            models.Index(
                fields=("school", "instructor", "weekday"),
                name="availability_weekly_idx",
            ),
            models.Index(
                fields=("school", "instructor", "date"),
                name="availability_date_idx",
            ),
        ]

    def __str__(self) -> str:
        owner = self.instructor or self.school
        day = self.date if self.date else self.get_weekday_display()
        availability = "dostępny" if self.is_available else "niedostępny"
        return f"{owner} - {day} {self.starts_at:%H:%M}-{self.ends_at:%H:%M} ({availability})"


class InstructorBookableLessonSlot(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="bookable_lesson_slots",
        on_delete=models.CASCADE,
    )
    instructor = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="bookable_lesson_slots",
        on_delete=models.CASCADE,
    )
    date = models.DateField()
    starts_at = models.TimeField()
    ends_at = models.TimeField()
    is_active = models.BooleanField(default=True)
    note = models.CharField(max_length=255, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("date", "starts_at", "id")
        constraints = [
            models.CheckConstraint(
                condition=models.Q(ends_at__gt=models.F("starts_at")),
                name="book_slot_end_after_start",
            ),
            models.UniqueConstraint(
                fields=("school", "instructor", "date", "starts_at", "ends_at"),
                condition=models.Q(is_active=True),
                name="uniq_active_book_slot",
            ),
        ]
        indexes = [
            models.Index(
                fields=("school", "instructor", "date", "is_active"),
                name="book_slot_lookup_idx",
            ),
        ]

    def __str__(self) -> str:
        active = "aktywny" if self.is_active else "ukryty"
        return (
            f"{self.instructor} - {self.date} "
            f"{self.starts_at:%H:%M}-{self.ends_at:%H:%M} ({active})"
        )
