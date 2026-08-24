import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone

from apps.common.db_scope import TenantScopedManager

from .choices import (
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembershipAuditAction,
    SchoolStaffMembershipStatus,
)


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

    # The floor is the policy from migration 0109 inside a request and this
    # manager outside one. The one read the policy cannot serve - the lookup
    # that proves which school the request is in - goes through
    # `db_scope.scope_bootstrap()` and is the single named exception
    # (L26-SEC-09).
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
    position = models.CharField(max_length=120, blank=True)
    instructor_record_number = models.CharField(max_length=64, blank=True)
    # L26-FIN-03: what the school pays this instructor for an hour of driving,
    # in whole złote like every other amount. Null means "not agreed", the
    # settlement then reports the hours and says the rate is missing, instead of
    # inventing a zero that reads like "we owe nothing".
    hourly_rate = models.PositiveIntegerField(null=True, blank=True)
    categories = models.JSONField(default=list, blank=True)
    # L26-KAD-01: an instructor stops being allowed to teach the day one of
    # these lapses, and the school finds out from the register, or from an
    # inspection. Vehicles have had their deadlines since FLO-01; the people
    # driving them did not. Optional: a school that does not track a date leaves
    # it empty and gets no alert for it, rather than a false one.
    medical_exam_valid_until = models.DateField(null=True, blank=True)
    psychological_exam_valid_until = models.DateField(null=True, blank=True)
    instructor_licence_valid_until = models.DateField(null=True, blank=True)
    permissions = models.JSONField(default=dict, blank=True)
    # Role attributes are NOT stored. They were, as four columns filled once by
    # the migration that introduced them (ABAC-01) and never maintained
    # afterwards, every membership created since carried False in all four,
    # which quietly broke a lookup and a classification rule that trusted them.
    # ``permissions.get_role_attributes`` derives them from ``permissions``
    # instead: the map every gate already enforces, so a role cannot drift from
    # the access it names (ABAC-02).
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

    uuid = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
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
