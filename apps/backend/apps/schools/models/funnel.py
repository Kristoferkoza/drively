"""Self-hosted event log for the discovery funnel.

No personal data by construction, so there is no user, e-mail or IP column and none may be added, authenticated traffic being told apart by a boolean; `dedupe_key` is unique so a retry is refused by the schema rather than by whichever caller remembered to check, and a session is a rotating opaque token generated per visit.
"""

import uuid

from django.db import models

from .choices import FunnelEventType


class FunnelEvent(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    event_type = models.CharField(max_length=32, choices=FunnelEventType.choices)
    occurred_at = models.DateTimeField()

    # Public vs signed-in traffic, which is the split the funnel is read by. A
    # boolean and not a user reference, on purpose: see the module docstring.
    is_authenticated = models.BooleanField(default=False)

    # Opaque per-visit token from the client. Groups the steps of one journey
    # and identifies nobody.
    session_key = models.CharField(max_length=64)

    # What the step was about, when it had a subject. A search with no results
    # has no school, which is exactly the row worth counting.
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="funnel_events",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    category = models.CharField(max_length=8, blank=True)

    # session + event + subject + minute, computed by the caller. Unique, so a
    # repeated write is a no-op rather than a double count.
    dedupe_key = models.CharField(max_length=128, unique=True)

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-occurred_at", "-id")
        indexes = [
            models.Index(
                fields=("event_type", "occurred_at"),
                name="funnel_event_type_time_idx",
            ),
            models.Index(
                fields=("school", "occurred_at"),
                name="funnel_event_school_idx",
            ),
            models.Index(
                fields=("session_key", "occurred_at"),
                name="funnel_event_session_idx",
            ),
        ]

    def __str__(self) -> str:
        subject = self.school.name if self.school else "bez szkoły"
        return f"{self.get_event_type_display()} - {subject}"
