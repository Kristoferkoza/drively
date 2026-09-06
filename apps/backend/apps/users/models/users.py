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


UserManager.__module__ = "apps.users.models"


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
                message="Podaj poprawny numer telefonu.",
            )
        ],
    )
    data_confirmed_at = models.DateTimeField(null=True, blank=True)
    terms_accepted_at = models.DateTimeField(null=True, blank=True)
    privacy_accepted_at = models.DateTimeField(null=True, blank=True)
    # Which text was agreed to, not only when (L26-OPER-03). Empty means an
    # account that accepted before versions were recorded, and that reads as
    # "owes an acceptance" rather than as a guess about what it agreed to.
    terms_accepted_version = models.CharField(max_length=16, blank=True, default="")
    privacy_accepted_version = models.CharField(max_length=16, blank=True, default="")
    avatar_url = models.URLField(blank=True)
    last_password_change_at = models.DateTimeField(null=True, blank=True)
    email_verified_at = models.DateTimeField(null=True, blank=True)
    # Set when the person asked to be deleted. The row survives because the
    # school's documentation refers to it, but it no longer describes anybody.
    anonymized_at = models.DateTimeField(null=True, blank=True)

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
    # A boolean alone proves nothing was ever demonstrated (QA-MAIL-004, art.
    # 7(1)/7(3) GDPR): which text was agreed to, when, and, since this is the
    # one preference GDPR requires provable withdrawal for, when it stopped
    # being true. Mirrors terms_accepted_at/terms_accepted_version above.
    marketing_consent_at = models.DateTimeField(null=True, blank=True)
    marketing_consent_version = models.CharField(max_length=16, blank=True, default="")
    marketing_consent_withdrawn_at = models.DateTimeField(null=True, blank=True)
    show_learning_section = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "user notification preferences"
        verbose_name_plural = "user notification preferences"

    def __str__(self) -> str:
        return f"Preferences for {self.user.email}"
