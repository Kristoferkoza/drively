import uuid

from django.contrib.auth.base_user import BaseUserManager
from django.contrib.auth.models import AbstractUser
from django.core.validators import RegexValidator
from django.db import models
from django.utils.translation import gettext_lazy as _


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
