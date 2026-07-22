import uuid

from django.conf import settings
from django.db import models

from apps.common.db_scope import TenantScopedManager


class CourseChatMessage(models.Model):
    """Message in a course chat thread (student <-> school).

    No editing or deletion in v1 - the thread is a plain record of
    school-student communication (useful in disputes).
    """

    # SEC-07: see CourseDocument - a thread read with no scope is a bug, not a
    # request for every school's messages.
    objects = TenantScopedManager()

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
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
