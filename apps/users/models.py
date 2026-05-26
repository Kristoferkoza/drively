import uuid

from django.contrib.auth.base_user import BaseUserManager
from django.contrib.auth.models import AbstractUser
from django.core.validators import RegexValidator
from django.db import models
from django.utils import timezone
from django.utils.translation import gettext_lazy as _


class UserNotificationType(models.TextChoices):
    """Supported categories for in-app notifications."""

    LESSON_REMINDER = "lesson_reminder", "Przypomnienie o jeździe"
    LESSON_CONFIRMED = "lesson_confirmed", "Jazda potwierdzona"
    LESSON_RESCHEDULED = "lesson_rescheduled", "Zmiana terminu jazdy"
    LESSON_CANCELLED = "lesson_cancelled", "Jazda odwołana"
    AVAILABILITY_REQUEST = "availability_request", "Prośba o dostępność"
    NEW_STUDENT_ASSIGNED = "new_student_assigned", "Nowy kursant"
    REQUIREMENT_MISSING = "requirement_missing", "Brak wymagania"
    DEADLINE_REMINDER = "deadline_reminder", "Przypomnienie o terminie"
    EXAM_SCHEDULED = "exam_scheduled", "Egzamin zaplanowany"
    EXAM_RESULT = "exam_result", "Wynik egzaminu"
    PAYMENT_DUE = "payment_due", "Płatność wymagana"
    PAYMENT_OVERDUE = "payment_overdue", "Płatność po terminie"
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


class UserManager(BaseUserManager):
    """User manager that uses e-mail as the unique identifier."""

    use_in_migrations = True

    def create_user(self, email: str, password: str | None = None, **extra_fields):
        if not email:
            raise ValueError("The e-mail address is required.")

        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email: str, password: str | None = None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")

        return self.create_user(email, password, **extra_fields)


class User(AbstractUser):
    """Application user authenticated with e-mail and password."""

    username = None
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    email = models.EmailField(_("email address"), unique=True)
    birth_date = models.DateField(null=True, blank=True)
    phone = models.CharField(
        max_length=32,
        blank=True,
        validators=[
            RegexValidator(
                regex=r"^\+?[0-9\s-]{7,}$",
                message="Enter a valid phone number.",
            )
        ],
    )
    data_confirmed_at = models.DateTimeField(null=True, blank=True)
    terms_accepted_at = models.DateTimeField(null=True, blank=True)
    privacy_accepted_at = models.DateTimeField(null=True, blank=True)
    avatar_url = models.URLField(blank=True)
    last_password_change_at = models.DateTimeField(null=True, blank=True)
    email_verified_at = models.DateTimeField(null=True, blank=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS: list[str] = []

    objects = UserManager()

    def __str__(self) -> str:
        return self.email


class UserNotificationPreferences(models.Model):
    """Notification and UI preferences for a user profile."""

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="notification_preferences",
    )
    email = models.BooleanField(default=True)
    push = models.BooleanField(default=True)
    sms = models.BooleanField(default=False)
    lesson_reminders = models.BooleanField(default=True)
    exam_reminders = models.BooleanField(default=True)
    progress_updates = models.BooleanField(default=True)
    marketing = models.BooleanField(default=False)
    show_learning_section = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "user notification preferences"
        verbose_name_plural = "user notification preferences"

    def __str__(self) -> str:
        return f"Preferences for {self.user.email}"


class UserLoginEvent(models.Model):
    """A lightweight audit entry created after a successful sign-in."""

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="login_events",
    )
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.TextField(blank=True)
    device = models.CharField(max_length=160, blank=True)
    location = models.CharField(max_length=160, blank=True)
    logged_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-logged_at", "-id")
        indexes = [
            models.Index(
                fields=("user", "-logged_at"),
                name="user_login_event_user_time_idx",
            ),
        ]
        verbose_name = "user login event"
        verbose_name_plural = "user login events"

    def __str__(self) -> str:
        return f"{self.user.email} at {self.logged_at:%Y-%m-%d %H:%M:%S}"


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
