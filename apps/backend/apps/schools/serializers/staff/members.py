from rest_framework import serializers

from ...models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    DrivingLessonStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ...models.choices import SchoolStaffDataScope
from ...permissions import WORK_PERMISSION_PRESETS, normalize_work_permissions
from ...presenters.availability import build_date_exceptions, build_weekly_availability
from ...presenters.users import get_user_display_name
from ..lessons import DrivingLessonSerializer
from ..work_permissions import WorkPermissionsSerializerMixin


class SchoolStaffMemberSerializer(
    WorkPermissionsSerializerMixin,
    serializers.ModelSerializer,
):
    uuid = serializers.UUIDField(source="user.uuid")
    firstName = serializers.CharField(source="user.first_name", allow_blank=True)
    lastName = serializers.CharField(source="user.last_name", allow_blank=True)
    email = serializers.EmailField(source="user.email")
    status = serializers.SerializerMethodField()
    joinDate = serializers.SerializerMethodField()
    schoolUuid = serializers.UUIDField(source="school.uuid")
    preferredLessonDurationMinutes = serializers.IntegerField(
        source="preferred_lesson_duration_minutes",
    )
    # What the roster shows about a person's access. QA-WEB-036 put a derived
    # role here because the free-text `position` was never written by the panel
    # and read empty; the role has since turned out to be a guess that moved
    # when an unrelated key was granted, so the roster reports the stored scope
    # and `position` is gone from the model entirely.
    dataScope = serializers.CharField(source="data_scope", read_only=True)

    class Meta:
        model = SchoolStaffMembership
        fields = (
            "uuid",
            "firstName",
            "lastName",
            "email",
            "dataScope",
            "preferredLessonDurationMinutes",
            "status",
            "joinDate",
            "permissions",
            "schoolUuid",
        )

    def get_status(self, membership):
        return "ACTIVE" if membership.status == SchoolStaffMembershipStatus.ACTIVE else "INACTIVE"

    def get_joinDate(self, membership):
        return membership.created_at.date().isoformat()


class StaffStudentSummarySerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    fullName = serializers.CharField()
    email = serializers.EmailField()
    category = serializers.CharField()
    courseLabel = serializers.CharField()
    nextLessonAt = serializers.DateTimeField(allow_null=True)


class SchoolStaffDetailSerializer(SchoolStaffMemberSerializer):
    phoneNumber = serializers.CharField(source="user.phone", allow_blank=True)
    categories = serializers.JSONField()
    # L26-KAD-01: the dates an instructor stops being allowed to teach on.
    medicalExamValidUntil = serializers.DateField(
        source="medical_exam_valid_until", allow_null=True
    )
    psychologicalExamValidUntil = serializers.DateField(
        source="psychological_exam_valid_until", allow_null=True
    )
    instructorLicenceValidUntil = serializers.DateField(
        source="instructor_licence_valid_until", allow_null=True
    )
    branchUuids = serializers.SerializerMethodField()
    activeStudents = serializers.SerializerMethodField()
    upcomingLessons = serializers.SerializerMethodField()
    lessonHistory = serializers.SerializerMethodField()
    weeklyAvailability = serializers.SerializerMethodField()
    dateExceptions = serializers.SerializerMethodField()
    # The raw transition-matrix value (QA-WEB-037), not the ACTIVE/INACTIVE
    # label `status` collapses to. The card that ends a membership needs to
    # tell "suspended" (reversible) from "revoked" (terminal) to offer the
    # right actions; the list's collapsed label is a separate concern.
    membershipStatus = serializers.CharField(source="status")

    class Meta(SchoolStaffMemberSerializer.Meta):
        fields = SchoolStaffMemberSerializer.Meta.fields + (
            "phoneNumber",
            "categories",
            "medicalExamValidUntil",
            "psychologicalExamValidUntil",
            "instructorLicenceValidUntil",
            "branchUuids",
            "activeStudents",
            "upcomingLessons",
            "lessonHistory",
            "weeklyAvailability",
            "dateExceptions",
            "membershipStatus",
        )

    def get_branchUuids(self, membership):
        # No marker to reconcile against: the write path clears this list
        # whenever the scope stops being "these branches", so whatever is
        # stored is what the member is actually posted to.
        return [str(uuid) for uuid in membership.branches.values_list("uuid", flat=True)]

    def _lessons(self, membership, attr, status=None, limit=8):
        lessons = getattr(membership, attr, None)
        if lessons is None:
            queryset = membership.driving_lessons.select_related(
                "category",
                "enrollment",
                "enrollment__user",
                "instructor",
                "instructor__user",
                "school",
                "vehicle",
            )
            if status is not None:
                queryset = queryset.filter(status=status)
            lessons = queryset.order_by("starts_at", "id")[:limit]
        return DrivingLessonSerializer(list(lessons)[:limit], many=True).data

    def get_activeStudents(self, membership):
        enrollments = getattr(membership, "prefetched_active_student_enrollments", None)
        if enrollments is None:
            enrollments = (
                CourseEnrollment.objects.filter(
                    school=membership.school,
                    driving_lessons__instructor=membership,
                    status=CourseEnrollmentStatus.ACTIVE,
                )
                .select_related("user")
                .distinct()
                .order_by("user__last_name", "user__first_name", "user__email")[:8]
            )
        return StaffStudentSummarySerializer(
            [
                {
                    "uuid": enrollment.uuid,
                    "fullName": get_user_display_name(enrollment.user),
                    "email": enrollment.user.email,
                    "category": enrollment.category,
                    "courseLabel": enrollment.course_label,
                    "nextLessonAt": enrollment.next_lesson_at,
                }
                for enrollment in enrollments
            ],
            many=True,
        ).data

    def get_upcomingLessons(self, membership):
        return self._lessons(
            membership,
            "prefetched_upcoming_staff_lessons",
            status=DrivingLessonStatus.SCHEDULED,
            limit=8,
        )

    def get_lessonHistory(self, membership):
        lessons = getattr(membership, "prefetched_staff_lesson_history", None)
        if lessons is None:
            lessons = (
                membership.driving_lessons.exclude(
                    status=DrivingLessonStatus.SCHEDULED,
                )
                .select_related(
                    "category",
                    "enrollment",
                    "enrollment__user",
                    "instructor",
                    "instructor__user",
                    "school",
                    "vehicle",
                )
                .order_by("-starts_at", "-id")[:8]
            )
        return DrivingLessonSerializer(list(lessons)[:8], many=True).data

    def get_weeklyAvailability(self, membership):
        slots = getattr(membership, "prefetched_availability_slots", None)
        if slots is None:
            slots = membership.availability_slots.filter(date__isnull=True)
        return build_weekly_availability(slots)

    def get_dateExceptions(self, membership):
        slots = getattr(membership, "prefetched_availability_slots", None)
        if slots is None:
            slots = membership.availability_slots.filter(date__isnull=False)
        return build_date_exceptions(slots)


class SchoolStaffListResponseSerializer(serializers.Serializer):
    items = SchoolStaffMemberSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    pendingRequestsCount = serializers.IntegerField(min_value=0)


class SchoolStaffPermissionsUpdateSerializer(serializers.Serializer):
    """The permission set an admin writes onto an existing membership (UST-01).

    A complete map, not a patch: sending only the keys that change would make
    "take this away" indistinguishable from "leave it alone", and revoking is
    the half that matters. Unknown keys are dropped and missing keys read as
    false through ``normalize_work_permissions``, so the stored map always has
    exactly the keys the backend knows.
    """

    permissions = serializers.DictField(child=serializers.BooleanField(), required=False)
    # A named preset instead of the map. Resolved here rather than by the client,
    # because a client carrying its own copy of the preset is a second statement
    # of the same policy - and a drifted copy grants the wrong thing silently
    # instead of failing loudly. Screens too small for a 35-checkbox grid (the
    # phone) send this; the panel still sends the full map.
    preset = serializers.ChoiceField(
        choices=sorted(WORK_PERMISSION_PRESETS.keys()),
        required=False,
    )

    # The second dimension, written on the same screen and in the same request.
    # Optional: a caller changing only the permission map leaves reach alone,
    # and the two are independent by design.
    dataScope = serializers.ChoiceField(
        source="data_scope",
        choices=SchoolStaffDataScope.values,
        required=False,
    )
    # Which branches, when the scope says "these branches". Sent with the scope
    # rather than through a second endpoint: they are one decision on one card,
    # and splitting them would let a save land half-applied.
    branchUuids = serializers.ListField(
        source="branch_uuids",
        child=serializers.UUIDField(),
        required=False,
    )

    def validate_permissions(self, value):
        return normalize_work_permissions(value)

    def validate(self, attrs):
        if "preset" in attrs and "permissions" in attrs:
            raise serializers.ValidationError(
                "Podaj albo zestaw uprawnień, albo preset roli, nie oba."
            )
        if "preset" in attrs:
            attrs["permissions"] = normalize_work_permissions(
                WORK_PERMISSION_PRESETS[attrs["preset"]],
            )
        elif "permissions" not in attrs and "data_scope" not in attrs:
            raise serializers.ValidationError(
                "Podaj zestaw uprawnień, preset roli albo zakres danych."
            )
        return attrs


class SchoolStaffCertificatesUpdateSerializer(serializers.Serializer):
    """The three teaching-eligibility deadlines an admin records for an
    instructor (L26-KAD-01, QA-WEB-044).

    The whole set is replaced, not merged, the same rule
    ``SchoolStaffPermissionsUpdateSerializer`` uses for its map. All three keys
    are required (``null`` clears a date): this is public REST surface under
    ``PATCH``, and there is no audit trail on this field the way there is on
    permissions, so a client that leaves a key out gets a 400 instead of
    silently wiping the other two dates a partial payload never mentioned.
    """

    medicalExamValidUntil = serializers.DateField(allow_null=True)
    psychologicalExamValidUntil = serializers.DateField(allow_null=True)
    instructorLicenceValidUntil = serializers.DateField(allow_null=True)


class SchoolStaffMembershipStatusUpdateSerializer(serializers.Serializer):
    """The status an admin sends a membership to from the staff card (QA-WEB-037).

    Only the three states an admin can choose from the panel: suspend (a
    reversible pause), restore from a suspension, or revoke (the terminal end
    of a membership, mirroring how a school retires a vehicle or an offer).
    ``invited``/``pending`` describe how a membership starts, never a target an
    admin picks here; ``transition_membership_status`` also rejects them, this
    just gives an unreachable request a clear 400 instead of a generic one.
    """

    status = serializers.ChoiceField(
        choices=(
            SchoolStaffMembershipStatus.ACTIVE,
            SchoolStaffMembershipStatus.SUSPENDED,
            SchoolStaffMembershipStatus.REVOKED,
        ),
    )


class SchoolStaffMembershipStatusSerializer(serializers.Serializer):
    """The membership status after a transition (QA-WEB-037)."""

    status = serializers.CharField()


class PermissionPairSerializer(serializers.Serializer):
    """One view/manage pair, drawn as a single three-state control."""

    key = serializers.CharField()
    label = serializers.CharField()
    viewKey = serializers.CharField()
    manageKey = serializers.CharField()


class PermissionFlagSerializer(serializers.Serializer):
    """A permission with no counterpart, drawn as a plain checkbox."""

    key = serializers.CharField()
    label = serializers.CharField()


class PermissionGroupSerializer(serializers.Serializer):
    key = serializers.CharField()
    label = serializers.CharField()
    pairs = PermissionPairSerializer(many=True)
    flags = PermissionFlagSerializer(many=True)


class PermissionImplicationSerializer(serializers.Serializer):
    """Access a key grants inside another group, shown so the card cannot lie."""

    when = serializers.CharField()
    group = serializers.CharField()
    label = serializers.CharField()
    via = serializers.CharField()


class PermissionCatalogBranchSerializer(serializers.Serializer):
    """A branch the access card can post someone to.

    Carried by the catalog rather than fetched from the branch endpoint: that
    one is gated on reading school settings, and managing staff access is a
    different key. Somebody who may scope a colleague but not open the settings
    tab would otherwise see the scope option and no branches to pick.
    """

    uuid = serializers.UUIDField()
    name = serializers.CharField()


class SchoolPermissionCatalogSerializer(serializers.Serializer):
    groups = PermissionGroupSerializer(many=True)
    implications = PermissionImplicationSerializer(many=True)
    branches = PermissionCatalogBranchSerializer(many=True)
