import uuid

from django.db import models

from .users import User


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
