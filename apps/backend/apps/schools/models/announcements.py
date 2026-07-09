import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone

from .choices import SchoolAnnouncementVisibility


class SchoolAnnouncement(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="announcements",
        on_delete=models.CASCADE,
    )
    title = models.CharField(max_length=150)
    content = models.TextField()
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="school_announcements",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    pinned = models.BooleanField(default=False)
    visibility = models.CharField(
        max_length=20,
        choices=SchoolAnnouncementVisibility.choices,
        default=SchoolAnnouncementVisibility.STAFF,
    )
    published_at = models.DateTimeField(default=timezone.now)
    edited_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-pinned", "-published_at", "-created_at")
        indexes = [
            models.Index(
                fields=("school", "visibility", "pinned", "published_at"),
                name="school_announcement_list_idx",
            ),
            models.Index(fields=("author", "published_at")),
        ]

    def __str__(self) -> str:
        return f"{self.school.name} - {self.title}"
