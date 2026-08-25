import uuid

from django.db import models
from django.utils import timezone

from .users import User


class UserNotificationType(models.TextChoices):
    """Supported categories for in-app notifications."""

    LESSON_REMINDER = "lesson_reminder", "Przypomnienie o jeździe"
    LESSON_PROPOSED = "lesson_proposed", "Propozycja jazdy"
    LESSON_CONFIRMED = "lesson_confirmed", "Jazda potwierdzona"
    LESSON_RESCHEDULED = "lesson_rescheduled", "Zmiana terminu jazdy"
    LESSON_CANCELLED = "lesson_cancelled", "Jazda odwołana"
    LESSON_PROPOSAL_EXPIRED = (
        "lesson_proposal_expired",
        "Propozycja jazdy wygasła",
    )
    AVAILABILITY_REQUEST = "availability_request", "Prośba o dostępność"
    INSTRUCTOR_ASSIGNED = "instructor_assigned", "Instruktor przypisany"
    INSTRUCTOR_PROPOSAL = "instructor_proposal", "Propozycja instruktora"
    INSTRUCTOR_PROPOSAL_RESPONSE = (
        "instructor_proposal_response",
        "Odpowiedź na propozycję instruktora",
    )
    NEW_STUDENT_ASSIGNED = "new_student_assigned", "Nowy kursant"
    SCHOOL_JOIN_REQUEST_DECIDED = (
        "school_join_request_decided",
        "Decyzja w sprawie dołączenia do szkoły",
    )
    REQUIREMENT_MISSING = "requirement_missing", "Brak wymagania"
    DEADLINE_REMINDER = "deadline_reminder", "Przypomnienie o terminie"
    EXAM_SCHEDULED = "exam_scheduled", "Egzamin zaplanowany"
    EXAM_RESULT = "exam_result", "Wynik egzaminu"
    EXAM_REASSIGNED = "exam_reassigned", "Egzamin zmienił kursanta"
    PAYMENT_DUE = "payment_due", "Płatność wymagana"
    PAYMENT_OVERDUE = "payment_overdue", "Płatność po terminie"
    CHAT_MESSAGE = "chat_message", "Nowa wiadomość"
    PAYMENT_STATUS = "payment_status", "Status płatności"
    PAYMENT_REFUND = "payment_refund", "Zwrot płatności"
    PAYMENT_SUBSCRIPTION = "payment_subscription", "Subskrypcja płatnicza"
    PAYMENT_COMPLAINT = "payment_complaint", "Reklamacja płatności"
    DRIVER_ZONE_SUBMISSION = "driver_zone_submission", "Zgłoszenie w Strefie kierowcy"
    DRIVER_ZONE_JOB_ALERT = "driver_zone_job_alert", "Alert ofert pracy"
    DRIVER_ZONE_LEGAL_UPDATE = (
        "driver_zone_legal_update",
        "Aktualność prawna Strefy kierowcy",
    )
    DRIVER_ZONE_WEEKLY_DIGEST = (
        "driver_zone_weekly_digest",
        "Tygodniowy przegląd Strefy kierowcy",
    )
    SCHOOL_WEEKLY_REPORT = (
        "school_weekly_report",
        "Tygodniowy raport szkoły",
    )
    DOCUMENT_READY = "document_ready", "Dokument gotowy"
    ANNOUNCEMENT = "announcement", "Ogłoszenie"
    SYSTEM = "system", "Systemowe"


class UserNotificationPriority(models.TextChoices):
    """Notification priority values used by the UI."""

    LOW = "low", "Niski"
    MEDIUM = "medium", "Średni"
    HIGH = "high", "Wysoki"


class UserNotificationStatus(models.TextChoices):
    """Visual status of an in-app notification."""

    SUCCESS = "success", "Sukces"
    WARNING = "warning", "Ostrzeżenie"
    ERROR = "error", "Błąd"
    INFO = "info", "Informacja"


class UserNotificationDeliveryChannel(models.TextChoices):
    """Channels supported by the notification delivery pipeline."""

    PLATFORM = "platform", "Platforma"
    EMAIL = "email", "E-mail"
    SMS = "sms", "SMS"
    PUSH = "push", "Push"


class UserNotificationDeliveryStatus(models.TextChoices):
    """Processing status for a notification delivery attempt."""

    PENDING = "pending", "Oczekuje"
    DELIVERED = "delivered", "Dostarczono"
    FAILED = "failed", "Błąd"
    SKIPPED = "skipped", "Pominięto"


class UserNotification(models.Model):
    """Logical notification displayed in the platform inbox."""

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    type = models.CharField(
        max_length=40,
        choices=UserNotificationType.choices,
        default=UserNotificationType.SYSTEM,
    )
    title = models.CharField(max_length=160)
    message = models.TextField()
    status = models.CharField(
        max_length=20,
        choices=UserNotificationStatus.choices,
        default=UserNotificationStatus.INFO,
    )
    priority = models.CharField(
        max_length=20,
        choices=UserNotificationPriority.choices,
        default=UserNotificationPriority.MEDIUM,
    )
    read_at = models.DateTimeField(null=True, blank=True)
    school_name = models.CharField(max_length=255, blank=True)
    action_url = models.CharField(max_length=255, blank=True)
    action_label = models.CharField(max_length=80, blank=True)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at", "-id")
        constraints = [
            # A lesson reminder is about one lesson, and the generator dedupes
            # by looking for an existing row first. Two overlapping runs (a cron
            # overrun, a manual run during the scheduled one) both look, both
            # find nothing and both create, so the student gets two messages.
            # The database is the only place that can decide this race.
            models.UniqueConstraint(
                fields=("user", "type", "action_url"),
                condition=models.Q(type=UserNotificationType.LESSON_REMINDER),
                name="uniq_lesson_reminder_per_lesson",
            ),
        ]
        indexes = [
            models.Index(
                fields=("user", "read_at", "-created_at"),
                name="user_notification_unread_idx",
            ),
            models.Index(
                fields=("user", "-created_at"),
                name="user_notif_user_time_idx",
            ),
        ]
        verbose_name = "user notification"
        verbose_name_plural = "user notifications"

    def __str__(self) -> str:
        return f"{self.user.email} - {self.title}"

    @property
    def read(self) -> bool:
        return self.read_at is not None


class UserNotificationDelivery(models.Model):
    """Delivery state for one notification channel.

    A single logical notification can have multiple delivery rows: platform,
    e-mail, SMS and push. The platform channel is available immediately in the
    dashboard inbox; external channels can be processed asynchronously later.
    """

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    notification = models.ForeignKey(
        UserNotification,
        on_delete=models.CASCADE,
        related_name="deliveries",
    )
    channel = models.CharField(
        max_length=20,
        choices=UserNotificationDeliveryChannel.choices,
        default=UserNotificationDeliveryChannel.PLATFORM,
    )
    status = models.CharField(
        max_length=20,
        choices=UserNotificationDeliveryStatus.choices,
        default=UserNotificationDeliveryStatus.PENDING,
    )
    scheduled_at = models.DateTimeField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    provider_message_id = models.CharField(max_length=255, blank=True)
    error_message = models.TextField(blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [
            models.Index(
                fields=("channel", "status", "-created_at"),
                name="notif_delivery_queue_idx",
            ),
            models.Index(
                fields=("notification", "channel"),
                name="notif_delivery_notif_chan_idx",
            ),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=("notification", "channel"),
                name="unique_notification_delivery_channel",
            ),
        ]
        verbose_name = "user notification delivery"
        verbose_name_plural = "user notification deliveries"

    def __str__(self) -> str:
        return f"{self.notification_id} via {self.channel}: {self.status}"
