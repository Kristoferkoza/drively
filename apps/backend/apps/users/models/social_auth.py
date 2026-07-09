import hashlib
import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone


class SocialAuthProvider(models.TextChoices):
    GOOGLE = "google", "Google"
    FACEBOOK = "facebook", "Facebook"


class SocialAuthTokenKind(models.TextChoices):
    LOGIN = "login", "Login"
    ONBOARDING = "onboarding", "Onboarding"


def hash_social_auth_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


class SocialAccount(models.Model):
    """External identity linked to a fully onboarded Drivingo user."""

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="social_accounts",
    )
    provider = models.CharField(max_length=32, choices=SocialAuthProvider.choices)
    provider_user_id = models.CharField(max_length=255)
    email = models.EmailField()
    display_name = models.CharField(max_length=255, blank=True)
    avatar_url = models.URLField(max_length=500, blank=True)
    connected_at = models.DateTimeField(auto_now_add=True)
    last_login_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=("provider", "provider_user_id"),
                name="unique_social_account_provider_user",
            ),
            models.UniqueConstraint(
                fields=("user", "provider"),
                name="unique_social_account_user_provider",
            ),
        ]
        indexes = [
            models.Index(fields=("provider", "provider_user_id")),
            models.Index(fields=("email",)),
        ]

    def __str__(self) -> str:
        return f"{self.provider}:{self.email}"


class SocialAuthToken(models.Model):
    """Short-lived one-time token used by the frontend after OAuth redirects."""

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    token_hash = models.CharField(max_length=64, unique=True)
    kind = models.CharField(max_length=32, choices=SocialAuthTokenKind.choices)
    provider = models.CharField(max_length=32, choices=SocialAuthProvider.choices)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="social_auth_tokens",
    )
    provider_user_id = models.CharField(max_length=255)
    email = models.EmailField()
    first_name = models.CharField(max_length=150, blank=True)
    last_name = models.CharField(max_length=150, blank=True)
    avatar_url = models.URLField(max_length=500, blank=True)
    expires_at = models.DateTimeField()
    used_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [
            models.Index(fields=("token_hash",)),
            models.Index(fields=("expires_at",)),
        ]

    def is_expired(self) -> bool:
        return self.expires_at <= timezone.now()

    def mark_used(self) -> None:
        self.used_at = timezone.now()
        self.save(update_fields=("used_at",))

    def __str__(self) -> str:
        return f"{self.provider}:{self.kind}:{self.email}"
