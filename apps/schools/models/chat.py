import uuid

from django.conf import settings
from django.db import models


class CourseChatMessage(models.Model):
    """Wiadomosc w watku czatu kursu (kursant <-> szkola).

    Bez edycji i usuwania w v1 - watek jest prostym sladem komunikacji
    szkola-kursant (przydatnym przy sporach).
    """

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
    """Znacznik "przeczytane do" per uczestnik watku."""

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
