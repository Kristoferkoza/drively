import uuid

from django.conf import settings
from django.db import models

from apps.common.db_scope import TenantScopedManager

from .choices import CandidateProfileStatus, DataSensitivity


class CandidateProfile(models.Model):
    """The driver candidate profile (PKK), as the regulation defines it.

    A profile belongs to a person and one category, and a school borrows it for the training rather than owning it (§ 8), which is why the borrow state lives here and not on the enrolment.
    """

    # The number is a person's paperwork, so the whole entity carries the tag.
    data_sensitivity = DataSensitivity.PERSONAL

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="candidate_profiles",
        on_delete=models.CASCADE,
    )
    category = models.CharField(max_length=16)
    # Empty until the office issues one: the profile exists from the moment the
    # candidate applies, and the number arrives up to two working days later
    # (§ 5 ust. 2).
    pkk_number = models.CharField(max_length=32, blank=True)
    status = models.CharField(
        max_length=16,
        choices=CandidateProfileStatus.choices,
        default=CandidateProfileStatus.AWAITING,
    )
    issued_at = models.DateField(null=True, blank=True)
    blocked_by_school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="blocked_candidate_profiles",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    blocked_at = models.DateTimeField(null=True, blank=True)
    released_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    # Two floors, like every table holding paperwork: the row level policy
    # inside a request, this manager outside one, where a command reading every
    # school says so through `global_scope()`.
    objects = TenantScopedManager()

    class Meta:
        verbose_name = "candidate profile"
        verbose_name_plural = "candidate profiles"
        constraints = [
            # One live profile per person per category, an archived one being
            # history: coming back for another category starts a new profile.
            models.UniqueConstraint(
                fields=("user", "category"),
                condition=~models.Q(status=CandidateProfileStatus.ARCHIVED),
                name="uniq_live_candidate_profile_per_category",
            ),
        ]
        indexes = [
            models.Index(fields=("user", "status")),
            models.Index(fields=("blocked_by_school", "status")),
        ]

    def __str__(self) -> str:
        return f"PKK {self.user} kat. {self.category} ({self.status})"
