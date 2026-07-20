import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone

from .choices import (
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembershipAuditAction,
    SchoolStaffMembershipStatus,
)


class SchoolInstructor(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    school = models.ForeignKey(
        "schools.DrivingSchool",
        related_name="instructors",
        on_delete=models.CASCADE,
    )
    name = models.CharField(max_length=255)
    avatar_url = models.URLField(blank=True)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    experience_years = models.PositiveSmallIntegerField(default=0)
    categories = models.JSONField(default=list, blank=True)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ("name",)

    def __str__(self) -> str:
        return f"{self.name} @ {self.school.name}"


class SchoolStaffMembership(models.Model):
    """Staff member of a driving school.

    A membership is never hard-deleted: the instructor hours it links to are
    legally bound training records. Deactivation goes through ``status``
    (``apps.schools.services.membership``), and both foreign keys are
    ``PROTECT`` so deleting a user or a school cannot remove the membership as
    a cascade side effect.
    """

    class PreferredLessonDuration(models.IntegerChoices):
        SIXTY = 60, "60 minut"
        NINETY = 90, "90 minut"
        ONE_TWENTY = 120, "120 minut"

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
    position = models.CharField(max_length=120, blank=True)
    instructor_record_number = models.CharField(max_length=64, blank=True)
    categories = models.JSONField(default=list, blank=True)
    permissions = models.JSONField(default=dict, blank=True)
    # Role attributes (ABAC-01 layer 2). Subject attributes derived once from the
    # permission preset by the introducing migration, then editable
    # independently. NOT yet used for authorization (expand phase) — authz still
    # reads ``permissions``. ``is_owner`` is the full-access preset; the others
    # are the manage-tier / office-tier / teaching markers, mirrored from the web
    # role heuristic (``work-permissions/utils.ts``) so the backfill reproduces
    # today's role labels exactly, without granting any new permission.
    is_owner = models.BooleanField(default=False)
    is_manager = models.BooleanField(default=False)
    is_office = models.BooleanField(default=False)
    is_instructor = models.BooleanField(default=False)
    # Branch scope (IDENT-02). ``all_branches`` is the explicit, fail-closed
    # marker for school-wide access: an empty ``branches`` set never means
    # "all". When ``all_branches`` is False the membership only reaches
    # resources of the branches listed in ``branches``.
    all_branches = models.BooleanField(default=True)
    branches = models.ManyToManyField(
        "schools.Branch",
        related_name="staff_memberships",
        blank=True,
    )
    active_students_count = models.PositiveIntegerField(default=0)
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

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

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


class SchoolStaffMembershipAudit(models.Model):
    """Immutable log of every SchoolStaffMembership status transition and
    permissions change.

    Written exclusively by ``apps.schools.services.membership``, which is the
    only place allowed to mutate ``SchoolStaffMembership.status`` or
    ``SchoolStaffMembership.permissions``. Status transitions fill
    ``from_status``/``to_status``; permissions changes fill
    ``from_permissions``/``to_permissions``.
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
        return f"{self.membership} {self.from_status} -> {self.to_status}"


class SchoolStaffJoinRequest(models.Model):
    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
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
