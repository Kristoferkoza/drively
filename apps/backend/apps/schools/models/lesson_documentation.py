import uuid
from decimal import Decimal

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.utils import timezone

from .choices import (
    LessonDocumentationAuditAction,
    LessonDocumentationReminderLevel,
    LessonEntryAmendmentStatus,
    LessonOfficialEntryStatus,
    LessonSignatureMethod,
    LessonTeachingNoteVisibility,
)


class LessonOfficialEntry(models.Model):
    """Formal lesson documentation snapshot created after a driving lesson.

    This model intentionally duplicates selected lesson, student, instructor and
    vehicle values. Official training records must describe what was true at the
    time of the lesson, even if linked objects are changed later.

    ``lesson`` and ``school`` are ``PROTECT`` so that no cascade can destroy the
    training record as a side effect. Deleting the student user, the school or
    the lesson raises ``ProtectedError`` instead. Destroying an entry is a
    deliberate, separately authorized act governed by the retention rules of
    § 18 of Dz.U. 2018 poz. 1885, never a consequence of removing something else.
    """

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    lesson = models.OneToOneField(
        "schools.DrivingLesson",
        related_name="official_entry",
        on_delete=models.PROTECT,
    )
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="lesson_official_entries",
        on_delete=models.PROTECT,
    )
    enrollment = models.ForeignKey(
        "schools.CourseEnrollment",
        related_name="lesson_official_entries",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )

    student_name_snapshot = models.CharField(max_length=255, blank=True)
    category_snapshot = models.CharField(max_length=16)
    vehicle_registration_snapshot = models.CharField(max_length=32, blank=True)
    instructor_name_snapshot = models.CharField(max_length=255, blank=True)
    instructor_record_number_snapshot = models.CharField(max_length=64, blank=True)

    lesson_date = models.DateField()
    started_at = models.DateTimeField()
    ended_at = models.DateTimeField()
    duration_minutes = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(600)]
    )
    practice_units = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        validators=[
            MinValueValidator(Decimal("0.25")),
            MaxValueValidator(Decimal("10.00")),
        ],
    )
    kilometers = models.DecimalField(
        max_digits=7,
        decimal_places=1,
        null=True,
        blank=True,
        validators=[MinValueValidator(Decimal("0.0")), MaxValueValidator(Decimal("1000.0"))],
    )
    official_topic = models.CharField(max_length=255, blank=True)

    status = models.CharField(
        max_length=32,
        choices=LessonOfficialEntryStatus.choices,
        default=LessonOfficialEntryStatus.DRAFT,
    )
    instructor_signed_at = models.DateTimeField(null=True, blank=True)
    instructor_signature_method = models.CharField(
        max_length=32,
        choices=LessonSignatureMethod.choices,
        blank=True,
    )
    student_signed_at = models.DateTimeField(null=True, blank=True)
    student_signature_method = models.CharField(
        max_length=32,
        choices=LessonSignatureMethod.choices,
        blank=True,
    )
    locked_at = models.DateTimeField(null=True, blank=True)
    locked_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="locked_lesson_official_entries",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="created_lesson_official_entries",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="updated_lesson_official_entries",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-lesson_date", "-started_at", "-id")
        constraints = [
            models.CheckConstraint(
                condition=models.Q(ended_at__gt=models.F("started_at")),
                name="lesson_official_entry_end_after_start",
            ),
            models.CheckConstraint(
                condition=(
                    models.Q(locked_at__isnull=True, locked_by__isnull=True)
                    | models.Q(locked_at__isnull=False)
                ),
                name="lesson_official_entry_lock_timestamp_required",
            ),
        ]
        indexes = [
            models.Index(
                fields=("school", "status", "lesson_date"),
                name="les_off_school_status_date_idx",
            ),
            models.Index(
                fields=("enrollment", "lesson_date"),
                name="les_off_enrollment_date_idx",
            ),
            models.Index(
                fields=("lesson", "status"),
                name="les_off_lesson_status_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.lesson} - documentation ({self.status})"

    @property
    def is_locked(self) -> bool:
        return self.locked_at is not None

    def clean(self):
        super().clean()
        if self.ended_at and self.started_at and self.ended_at <= self.started_at:
            raise ValidationError({"ended_at": "Godzina zakończenia musi być późniejsza."})
        if self.locked_by_id and self.locked_at is None:
            raise ValidationError({"locked_at": "Blokada wpisu wymaga znacznika czasu."})

    def lock(self, *, locked_by=None):
        if self.is_locked:
            return False
        self.locked_at = timezone.now()
        self.locked_by = locked_by
        self.status = LessonOfficialEntryStatus.LOCKED
        self.save(update_fields=["locked_at", "locked_by", "status", "updated_at"])
        return True


class LessonTeachingNote(models.Model):
    """Internal teaching note separated from the formal lesson documentation."""

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    lesson = models.OneToOneField(
        "schools.DrivingLesson",
        related_name="teaching_note",
        on_delete=models.CASCADE,
    )
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="lesson_teaching_notes",
        on_delete=models.CASCADE,
    )
    enrollment = models.ForeignKey(
        "schools.CourseEnrollment",
        related_name="lesson_teaching_notes",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    visibility = models.CharField(
        max_length=32,
        choices=LessonTeachingNoteVisibility.choices,
        default=LessonTeachingNoteVisibility.STAFF_ONLY,
    )
    program_topic = models.CharField(max_length=255, blank=True)
    route_summary = models.CharField(max_length=500, blank=True)
    tasks_performed = models.TextField(blank=True)
    mistakes = models.TextField(blank=True)
    instructor_interventions = models.TextField(blank=True)
    progress_rating = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(1), MaxValueValidator(5)],
    )
    next_lesson_plan = models.TextField(blank=True)
    private_note = models.TextField(blank=True)
    legacy_completion_note = models.TextField(blank=True)

    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="created_lesson_teaching_notes",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="updated_lesson_teaching_notes",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [
            models.Index(
                fields=("school", "visibility", "created_at"),
                name="les_note_school_vis_date_idx",
            ),
            models.Index(
                fields=("enrollment", "created_at"),
                name="les_note_enroll_created_idx",
            ),
            models.Index(
                fields=("lesson", "visibility"),
                name="les_note_lesson_vis_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.lesson} - teaching note ({self.visibility})"


class LessonDocumentationAuditLog(models.Model):
    """Append-only audit event for lesson documentation access and changes.

    The metadata field stores structural information only, such as changed field
    names or signature method. It must not store full note contents, PESEL/PKK,
    phone numbers, emails or other sensitive document values.

    Append-only means the log also survives the objects it describes.
    ``school`` and ``lesson`` are ``PROTECT``: an access log exists for lessons
    that never produced an official entry, so protecting the entry alone would
    still leave those records reachable by cascade.
    """

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="lesson_documentation_audit_logs",
        on_delete=models.PROTECT,
    )
    lesson = models.ForeignKey(
        "schools.DrivingLesson",
        related_name="documentation_audit_logs",
        on_delete=models.PROTECT,
    )
    official_entry = models.ForeignKey(
        "schools.LessonOfficialEntry",
        related_name="audit_logs",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    teaching_note = models.ForeignKey(
        "schools.LessonTeachingNote",
        related_name="audit_logs",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    membership = models.ForeignKey(
        "schools.SchoolStaffMembership",
        related_name="lesson_documentation_audit_logs",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="lesson_documentation_audit_logs",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    action = models.CharField(
        max_length=48,
        choices=LessonDocumentationAuditAction.choices,
    )
    metadata = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=512, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [
            models.Index(
                fields=("school", "lesson", "created_at"),
                name="les_doc_aud_school_lesson_idx",
            ),
            models.Index(
                fields=("actor", "created_at"),
                name="les_doc_aud_actor_date_idx",
            ),
            models.Index(
                fields=("action", "created_at"),
                name="les_doc_aud_action_date_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.lesson} - {self.action} at {self.created_at:%Y-%m-%d %H:%M}"


class LessonEntryAmendment(models.Model):
    """Requested correction for a signed or locked official lesson entry.

    Amendments are append-only requests. Creating an amendment must not silently
    modify the official entry; applying or rejecting it is handled by a separate
    approval workflow. The old value is stored only as a hash to keep the audit
    trail useful without duplicating sensitive record data.
    """

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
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
    # QA-DATA-003: set only for an approved `practiceUnits` correction, in the
    # same transaction as the `practice_done` propagation it records having
    # happened (or having been checked and found to need no write, for a
    # balance-sourced entry with no matched enrollment). Stays `None` forever
    # for every other field, which never touches `practice_done` at all.
    # Exists so a future backfill can tell "already synced" from "not yet"
    # without recomputing anything, and so the correction history can answer
    # whether and when a given amendment moved the course counter.
    practice_done_synced_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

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


class LessonDocumentationReminder(models.Model):
    """Audit log of completion reminders/escalations sent for an official entry."""

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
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
