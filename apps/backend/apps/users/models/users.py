from typing import ClassVar

from django.contrib.auth.base_user import BaseUserManager
from django.contrib.auth.models import AbstractUser
from django.db import models
from django.db.models.functions import Upper
from django.utils.encoding import punycode
from django.utils.translation import gettext_lazy as _

from apps.common.models import TimeStampedModel, UuidModel
from apps.users.phone import PHONE_MAX_LENGTH, phone_validator

# EmailValidator refuses a longer address, and the punycode step is quadratic in a label's length.
MAX_EMAIL_LENGTH = 320
# The e-mail column's length; a folded form past it is no address mail can reach.
EMAIL_COLUMN_LENGTH = 254


class UserManager(BaseUserManager["User"]):
    """User manager that uses e-mail as the unique identifier."""

    use_in_migrations = True

    @classmethod
    def normalize_email(cls, email: str | None) -> str:
        # Django lowers only the domain; one stored form keeps every path agreeing with the sign-in.
        email = super().normalize_email(email).lower()
        local, at, domain = email.rpartition("@")
        if not at or len(email) > MAX_EMAIL_LENGTH:
            return email
        try:
            # IDNA, as mail delivery applies it, so a domain in full-width letters is the ASCII one.
            folded = f"{local}{at}{punycode(domain)}"
        except UnicodeError:
            return email
        return folded if len(folded) <= EMAIL_COLUMN_LENGTH else email

    def get_by_natural_key(self, username: str | None) -> "User":
        # Exact on the stored form: iexact folds Unicode the login throttle's key keeps apart.
        return self.get(email=self.normalize_email(username))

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


class User(AbstractUser, UuidModel):
    """Application user authenticated with e-mail and password."""

    # The e-mail signs in; AbstractUser types the dropped field as a string.
    username = None  # type: ignore[assignment]
    email = models.EmailField(_("email address"), unique=True)
    birth_date = models.DateField(null=True, blank=True)
    phone = models.CharField(max_length=PHONE_MAX_LENGTH, blank=True, validators=[phone_validator])
    data_confirmed_at = models.DateTimeField(null=True, blank=True)
    terms_accepted_at = models.DateTimeField(null=True, blank=True)
    privacy_accepted_at = models.DateTimeField(null=True, blank=True)
    # Which text was agreed to, not only when. Empty means an
    # account that accepted before versions were recorded, and that reads as
    # "owes an acceptance" rather than as a guess about what it agreed to.
    terms_accepted_version = models.CharField(max_length=16, blank=True, default="")
    privacy_accepted_version = models.CharField(max_length=16, blank=True, default="")
    # As long as the sign-in provider's picture address it is copied from.
    avatar_url = models.URLField(max_length=500, blank=True)
    last_password_change_at = models.DateTimeField(null=True, blank=True)
    email_verified_at = models.DateTimeField(null=True, blank=True)
    # Set when the person asked to be deleted. The row survives because the
    # school's documentation refers to it, but it no longer describes anybody.
    anonymized_at = models.DateTimeField(null=True, blank=True)

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS: ClassVar[list[str]] = []

    # Signs people up by e-mail, so it is not the username-based manager AbstractUser declares.
    objects: ClassVar[UserManager] = UserManager()  # type: ignore[assignment]

    class Meta(AbstractUser.Meta):
        constraints = [
            # Upper, not Lower: `email__iexact` compiles to UPPER(email::text) on
            # PostgreSQL, so this one expression both refuses a case twin and
            # serves every sign-in lookup as an index.
            models.UniqueConstraint(Upper("email"), name="uniq_user_email_case_insensitive"),
        ]

    def __str__(self) -> str:
        return self.email

    @property
    def account_in_use(self) -> bool:
        """Whether the person uses the account, rather than merely having one a school entered.

        A school may send the way in exactly while this is false; after that the password is the person's business.
        """
        return bool(self.email_verified_at) or self.has_usable_password()


class UserNotificationPreferences(TimeStampedModel):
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
    # A boolean alone demonstrates nothing: which text was agreed to, when, and,
    # this being the one preference whose withdrawal has to be provable, when it
    # stopped being true.
    marketing_consent_at = models.DateTimeField(null=True, blank=True)
    marketing_consent_version = models.CharField(max_length=16, blank=True, default="")
    marketing_consent_withdrawn_at = models.DateTimeField(null=True, blank=True)
    show_learning_section = models.BooleanField(default=True)

    class Meta:
        verbose_name = "user notification preferences"
        verbose_name_plural = "user notification preferences"

    def __str__(self) -> str:
        return f"Preferences for {self.user.email}"
