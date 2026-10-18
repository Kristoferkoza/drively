from django.conf import settings
from django.db import models

from apps.common.models import TimeStampedModel, UuidModel

from .choices import (
    LessonDocumentationReminderLevel,
    LessonEntryAmendmentStatus,
)


class LessonEntryAmendment(UuidModel, TimeStampedModel):
    """Requested correction for a signed or locked official lesson entry.

    Append-only requests that never touch the entry themselves, and the old value is kept as a hash rather than a second copy of the record.
    """

    official_entry = models.ForeignKey(
        "schools.LessonOfficialEntry",
        related_name="amendments",
        on_delete=models.CASCADE,
    )
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="lesson_entry_amendments",
        on_delete=models.CASCADE,
    )
    lesson = models.ForeignKey(
        "schools.DrivingLesson",
        related_name="documentation_amendments",
        on_delete=models.CASCADE,
    )
    membership = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="lesson_entry_amendments",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    requested_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="requested_lesson_entry_amendments",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    resolved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="resolved_lesson_entry_amendments",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    status = models.CharField(
        max_length=24,
        choices=LessonEntryAmendmentStatus.choices,
        default=LessonEntryAmendmentStatus.PENDING,
    )
    field_name = models.CharField(max_length=64)
    field_label = models.CharField(max_length=128)
    old_value_hash = models.CharField(max_length=64)
    new_value = models.TextField()
    reason = models.TextField()
    resolution_note = models.TextField(blank=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    # Set only for an approved correction of the units or the hours, in the transaction
    # that propagated it, so the history can answer whether and when an
    # amendment moved the course counter without recomputing anything.
    practice_done_synced_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-created_at", "-id")
        constraints = [
            models.UniqueConstraint(
                fields=("official_entry", "field_name"),
                condition=models.Q(status=LessonEntryAmendmentStatus.PENDING),
                name="les_entry_amend_one_pending",
            ),
        ]
        indexes = [
            models.Index(
                fields=("school", "lesson", "created_at"),
                name="les_amend_school_lesson_idx",
            ),
            models.Index(
                fields=("official_entry", "status"),
                name="les_amend_entry_status_idx",
            ),
            models.Index(
                fields=("requested_by", "created_at"),
                name="les_amend_requester_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.lesson} - amendment {self.field_name} ({self.status})"


class LessonDocumentationReminder(UuidModel):
    """Audit log of completion reminders/escalations sent for an official entry."""

    official_entry = models.ForeignKey(
        "schools.LessonOfficialEntry",
        related_name="reminders",
        on_delete=models.CASCADE,
    )
    level = models.CharField(max_length=32, choices=LessonDocumentationReminderLevel.choices)
    recipient = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="lesson_documentation_reminders",
        on_delete=models.CASCADE,
    )
    notification = models.ForeignKey(
        "users.UserNotification",
        related_name="lesson_documentation_reminders",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    sent_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-sent_at", "-id")
        constraints = [
            models.UniqueConstraint(
                fields=("official_entry", "level", "recipient"),
                name="uniq_lesson_doc_reminder_entry_level_recipient",
            )
        ]

    def __str__(self) -> str:
        return f"{self.official_entry_id} - {self.level}"
