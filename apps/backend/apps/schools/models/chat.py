from django.conf import settings
from django.db import models

from apps.common.db_scope import TenantScopedManager
from apps.common.models import UuidModel


class CourseChatMessage(UuidModel):
    """Message in a course chat thread (student <-> school).

    No editing or deletion: the thread is a plain record of what was said, which is what a dispute needs.
    """

    # see CourseDocument - a thread read with no scope is a bug, not a
    # request for every school's messages.
    objects = TenantScopedManager()

    enrollment = models.ForeignKey(
        "schools.CourseEnrollment",
        related_name="chat_messages",
        on_delete=models.CASCADE,
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="course_chat_messages",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("created_at", "id")
        indexes = [models.Index(fields=("enrollment", "created_at"))]


class CourseChatReadState(models.Model):
    """Per-participant "read up to" marker for a thread."""

    enrollment = models.ForeignKey(
        "schools.CourseEnrollment",
        related_name="chat_read_states",
        on_delete=models.CASCADE,
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="course_chat_read_states",
        on_delete=models.CASCADE,
    )
    last_read_at = models.DateTimeField()

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=("enrollment", "user"),
                name="course_chat_read_state_unique",
            )
        ]

    def __str__(self) -> str:
        return f"{self.enrollment_id}: {self.user_id}"
