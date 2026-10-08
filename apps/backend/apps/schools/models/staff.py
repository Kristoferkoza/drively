from django.conf import settings
from django.db import models
from django.utils import timezone

from apps.common.db_scope import TenantScopedManager
from apps.common.models import TimeStampedModel, UuidModel

from .choices import (
    SchoolStaffDataScope,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembershipAuditAction,
    SchoolStaffMembershipStatus,
)


class SchoolStaffMembership(TimeStampedModel):
    """Staff member of a driving school.

    Never hard-deleted, the instructor hours behind it being legally bound training records, so both foreign keys are ``PROTECT`` and deactivation goes through ``status``.
    """

    class PreferredLessonDuration(models.IntegerChoices):
        SIXTY = 60, "60 minut"
        NINETY = 90, "90 minut"
        ONE_TWENTY = 120, "120 minut"

    # The floor is the row level policy inside a request and this manager
    # outside one, with one named exception: the lookup proving which school the
    # request is in goes through `db_scope.scope_bootstrap()`.
    objects = TenantScopedManager()

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="school_staff_memberships",
        on_delete=models.PROTECT,
    )
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="staff_memberships",
        on_delete=models.PROTECT,
    )
    instructor_record_number = models.CharField(max_length=64, blank=True)
    # What the school pays this instructor for an hour of driving, in whole
    # złote. Null means "not agreed", so the settlement reports the hours and
    # names the missing rate rather than inventing a zero.
    hourly_rate = models.PositiveIntegerField(null=True, blank=True)
    categories = models.JSONField(default=list, blank=True)
    # An instructor stops being allowed to teach the day one of these lapses,
    # and the school otherwise finds out from an inspection. Optional, so a
    # school that tracks no date gets no alert rather than a false one.
    medical_exam_valid_until = models.DateField(null=True, blank=True)
    psychological_exam_valid_until = models.DateField(null=True, blank=True)
    instructor_licence_valid_until = models.DateField(null=True, blank=True)
    permissions = models.JSONField(default=dict, blank=True)
    # The second dimension of access: ``permissions`` says what a member may do
    # and this says which records they may do it to, neither derived from the
    # other. ``OWN`` is the default, a membership nobody scoped seeing least.
    data_scope = models.CharField(
        max_length=16,
        choices=SchoolStaffDataScope.choices,
        default=SchoolStaffDataScope.OWN,
    )
    # Which branches this membership is posted to, read with ``data_scope``:
    # the list narrows reach only under ``BRANCHES`` and is cleared when the
    # scope moves, so a stale assignment cannot come back to life.
    branches = models.ManyToManyField(
        "schools.Branch",
        related_name="staff_memberships",
        blank=True,
    )
    preferred_lesson_duration_minutes = models.PositiveSmallIntegerField(
        choices=PreferredLessonDuration.choices,
        default=PreferredLessonDuration.NINETY,
    )
    next_lesson_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(
        max_length=20,
        choices=SchoolStaffMembershipStatus.choices,
        default=SchoolStaffMembershipStatus.ACTIVE,
    )
    invited_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="sent_school_staff_invitations",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    invited_at = models.DateTimeField(null=True, blank=True)
    accepted_at = models.DateTimeField(null=True, blank=True)
    revoked_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("school__name",)
        constraints = [
            models.UniqueConstraint(
                fields=("user", "school"),
                name="unique_school_staff_membership",
            ),
        ]
        indexes = [
            models.Index(
                fields=("user", "status"),
                name="schools_sch_user_id_e5a716_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.user} @ {self.school}"


class SchoolStaffMembershipAudit(UuidModel):
    """Immutable log of every membership status, permissions and teaching change.

    Written only by ``apps.schools.services.membership``, the one place allowed to mutate either field.
    """

    membership = models.ForeignKey(
        SchoolStaffMembership,
        related_name="audit_log",
        on_delete=models.CASCADE,
    )
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="school_staff_membership_audit_entries",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    action = models.CharField(
        max_length=20,
        choices=SchoolStaffMembershipAuditAction.choices,
        default=SchoolStaffMembershipAuditAction.STATE_CHANGED,
    )
    from_status = models.CharField(
        max_length=20,
        choices=SchoolStaffMembershipStatus.choices,
        blank=True,
    )
    to_status = models.CharField(
        max_length=20,
        choices=SchoolStaffMembershipStatus.choices,
        blank=True,
    )
    from_permissions = models.JSONField(null=True, blank=True)
    to_permissions = models.JSONField(null=True, blank=True)
    # The categories and record number before and after, the number being what the
    # official lesson card prints.
    from_teaching = models.JSONField(null=True, blank=True)
    to_teaching = models.JSONField(null=True, blank=True)
    reason = models.CharField(max_length=255, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at", "-id")
        indexes = [
            models.Index(
                fields=("membership", "-created_at"),
                name="staff_membership_audit_idx",
            ),
        ]

    def __str__(self) -> str:
        if self.action == SchoolStaffMembershipAuditAction.PERMISSIONS_CHANGED:
            return f"{self.membership} permissions changed"
        if self.action == SchoolStaffMembershipAuditAction.TEACHING_CHANGED:
            return f"{self.membership} teaching changed"
        return f"{self.membership} {self.from_status} -> {self.to_status}"


class SchoolStaffJoinRequest(UuidModel):
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="staff_join_requests",
        on_delete=models.CASCADE,
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="school_staff_join_requests",
        on_delete=models.CASCADE,
    )
    status = models.CharField(
        max_length=20,
        choices=SchoolStaffJoinRequestStatus.choices,
        default=SchoolStaffJoinRequestStatus.PENDING,
    )
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        related_name="reviewed_school_staff_join_requests",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
    )
    requested_at = models.DateTimeField(auto_now_add=True)
    responded_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ("-requested_at",)
        constraints = [
            models.UniqueConstraint(
                fields=("user", "school"),
                condition=models.Q(status=SchoolStaffJoinRequestStatus.PENDING),
                name="unique_pending_staff_join_req",
            ),
        ]
        indexes = [
            models.Index(
                fields=("school", "status", "requested_at"),
                name="school_join_school_status_idx",
            ),
            models.Index(
                fields=("user", "status"),
                name="school_join_user_status_idx",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.user} -> {self.school} ({self.status})"

    def approve(self, reviewer):
        self.status = SchoolStaffJoinRequestStatus.APPROVED
        self.reviewed_by = reviewer
        self.responded_at = timezone.now()
        self.save(update_fields=["status", "reviewed_by", "responded_at"])

    def reject(self, reviewer):
        self.status = SchoolStaffJoinRequestStatus.REJECTED
        self.reviewed_by = reviewer
        self.responded_at = timezone.now()
        self.save(update_fields=["status", "reviewed_by", "responded_at"])
