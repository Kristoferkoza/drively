from django.utils import timezone
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.common.date_fields import BoundedDateField, BoundedDateTimeField
from apps.licensing.models import LicenseCategory

from ...models import (
    DrivingLessonStatus,
    SchoolStaffDataScope,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ...permissions import WORK_PERMISSION_PRESETS, normalize_work_permissions
from ...presenters.availability import build_date_exceptions, build_weekly_availability
from ...presenters.users import get_user_display_name
from ...selectors.staff import get_staff_card_students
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
    # A yes/no for readers asking only whether someone works here now; both
    # rosters show membershipStatus, so a suspension and an ended one differ.
    isActive = serializers.SerializerMethodField()
    # The raw transition-matrix value rather than a collapsed label: the status
    # card offers different actions for a reversible suspension and a terminal
    # revocation, and the list names the same state with the same word.
    membershipStatus = serializers.CharField(source="status")
    joinDate = serializers.SerializerMethodField()
    schoolUuid = serializers.UUIDField(source="school.uuid")
    preferredLessonDurationMinutes = serializers.IntegerField(
        source="preferred_lesson_duration_minutes",
    )
    # What the roster shows about a person's access: the stored scope, because
    # a derived role moved whenever an unrelated key was granted.
    dataScope = serializers.CharField(source="data_scope", read_only=True)
    # The dates an instructor stops being allowed to teach on; the roster badges the nearest.
    medicalExamValidUntil = serializers.DateField(
        source="medical_exam_valid_until", allow_null=True
    )
    psychologicalExamValidUntil = serializers.DateField(
        source="psychological_exam_valid_until", allow_null=True
    )
    instructorLicenceValidUntil = serializers.DateField(
        source="instructor_licence_valid_until", allow_null=True
    )

    class Meta:
        model = SchoolStaffMembership
        fields: tuple[str, ...] = (
            "uuid",
            "firstName",
            "lastName",
            "email",
            "dataScope",
            "preferredLessonDurationMinutes",
            "isActive",
            "membershipStatus",
            "joinDate",
            "permissions",
            "schoolUuid",
            "medicalExamValidUntil",
            "psychologicalExamValidUntil",
            "instructorLicenceValidUntil",
        )

    def get_isActive(self, membership) -> bool:
        return membership.status == SchoolStaffMembershipStatus.ACTIVE

    def get_joinDate(self, membership) -> str:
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
    instructorRecordNumber = serializers.CharField(source="instructor_record_number")
    branchUuids = serializers.SerializerMethodField()
    updatedAt = serializers.DateTimeField(source="updated_at", read_only=True)
    # The whole count beside a preview of eight, so a tile never counts the preview.
    activeStudentsCount = serializers.SerializerMethodField()
    activeStudents = serializers.SerializerMethodField()
    upcomingLessonsCount = serializers.SerializerMethodField()
    upcomingLessons = serializers.SerializerMethodField()
    lessonHistory = serializers.SerializerMethodField()
    weeklyAvailability = serializers.SerializerMethodField()
    dateExceptions = serializers.SerializerMethodField()

    class Meta(SchoolStaffMemberSerializer.Meta):
        fields = (
            *SchoolStaffMemberSerializer.Meta.fields,
            "phoneNumber",
            "categories",
            "instructorRecordNumber",
            "branchUuids",
            "updatedAt",
            "activeStudentsCount",
            "activeStudents",
            "upcomingLessonsCount",
            "upcomingLessons",
            "lessonHistory",
            "weeklyAvailability",
            "dateExceptions",
        )

    def get_branchUuids(self, membership) -> list[str]:
        # No marker to reconcile against: the write path clears this list
        # whenever the scope stops being "these branches", so whatever is
        # stored is what the member is actually posted to.
        return [str(uuid) for uuid in membership.branches.values_list("uuid", flat=True)]

    def _upcoming_lessons(self, membership):
        # The detail view prefetches these; the permissions edit answers with an unprefetched row.
        if not hasattr(membership, "prefetched_upcoming_staff_lessons"):
            membership.prefetched_upcoming_staff_lessons = list(
                membership.driving_lessons.select_related(
                    "category",
                    "enrollment",
                    "enrollment__user",
                    "instructor",
                    "instructor__user",
                    "school",
                    "vehicle",
                )
                .filter(status=DrivingLessonStatus.SCHEDULED, starts_at__gte=timezone.now())
                .order_by("starts_at", "id")
            )
        return membership.prefetched_upcoming_staff_lessons

    def get_activeStudentsCount(self, membership) -> int:
        return get_staff_card_students(self.context["reader"], membership).count()

    @extend_schema_field(StaffStudentSummarySerializer(many=True))
    def get_activeStudents(self, membership):
        enrollments = (
            get_staff_card_students(self.context["reader"], membership)
            .select_related("user")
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

    def get_upcomingLessonsCount(self, membership) -> int:
        return len(self._upcoming_lessons(membership))

    @extend_schema_field(DrivingLessonSerializer(many=True))
    def get_upcomingLessons(self, membership):
        return DrivingLessonSerializer(self._upcoming_lessons(membership)[:8], many=True).data

    @extend_schema_field(DrivingLessonSerializer(many=True))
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

    @extend_schema_field(serializers.DictField())
    def get_weeklyAvailability(self, membership):
        slots = getattr(membership, "prefetched_availability_slots", None)
        if slots is None:
            slots = membership.availability_slots.filter(date__isnull=True)
        return build_weekly_availability(slots)

    @extend_schema_field(serializers.ListField(child=serializers.DictField()))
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
    """The permission set an admin writes onto an existing membership.

    A complete map rather than a patch, or "take this away" reads the same as "leave it alone", and normalisation keeps the stored keys to the ones the backend knows.
    """

    permissions = serializers.DictField(child=serializers.BooleanField(), required=False)
    # The card's read of the membership; a save from an older read is refused instead of undoing a colleague's edit.
    expectedUpdatedAt = BoundedDateTimeField(required=False)
    # A named preset instead of the map, resolved here because a client copy of
    # the policy grants the wrong thing silently when it drifts. The phone sends
    # this, the panel still sends the full map.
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
                "Podaj albo zestaw uprawnień, albo preset roli, nie oba.",
                code="permissions_or_preset_not_both",
            )
        if "preset" in attrs:
            attrs["permissions"] = normalize_work_permissions(
                WORK_PERMISSION_PRESETS[attrs["preset"]],
            )
        elif "permissions" not in attrs and "data_scope" not in attrs:
            raise serializers.ValidationError(
                "Podaj zestaw uprawnień, preset roli albo zakres danych.",
                code="permissions_payload_required",
            )
        return attrs


class SchoolStaffCertificatesUpdateSerializer(serializers.Serializer):
    """The three teaching-eligibility deadlines an admin records for an instructor.

    The whole set is replaced rather than merged and all three keys are required, ``null`` clearing a date, because there is no audit trail to recover a date a partial payload wiped.
    """

    medicalExamValidUntil = BoundedDateField(allow_null=True)
    psychologicalExamValidUntil = BoundedDateField(allow_null=True)
    instructorLicenceValidUntil = BoundedDateField(allow_null=True)
    # The card's read of the membership; a save from an older read is refused instead of undoing a colleague's edit.
    expectedUpdatedAt = BoundedDateTimeField(required=False)


class SchoolStaffTeachingUpdateSerializer(serializers.Serializer):
    """The licence categories an instructor teaches and their instructor record number.

    Both keys are required and replace what is stored, so a partial payload cannot wipe the other field.
    """

    # The catalogue holds about fifteen codes; the cap keeps a padded body from tying up a worker.
    categories = serializers.ListField(child=serializers.CharField(max_length=16), max_length=32)
    # The card's read of the membership; a save from an older read is refused instead of undoing a colleague's edit.
    expectedUpdatedAt = BoundedDateTimeField(required=False)
    instructorRecordNumber = serializers.CharField(max_length=64, allow_blank=True)

    def validate_categories(self, value):
        codes = []
        for raw_code in value:
            code = raw_code.strip().upper()
            if code in codes:
                raise serializers.ValidationError(
                    "Kategorie instruktora muszą być unikalne.", code="duplicate_categories"
                )
            codes.append(code)

        known = list(
            LicenseCategory.objects.filter(code__in=codes, is_active=True)
            .order_by("display_order", "code")
            .values_list("code", flat=True)
        )
        missing = sorted(set(codes) - set(known))
        if missing:
            raise serializers.ValidationError(
                f"Nieprawidłowe kategorie prawa jazdy: {', '.join(missing)}.",
                code="invalid_categories",
            )
        return known


class SchoolStaffMembershipStatusUpdateSerializer(serializers.Serializer):
    """The status an admin sends a membership to from the staff card.

    Suspend, restore and revoke only: ``invited`` and ``pending`` describe how a membership starts, so naming one here earns a clear 400 rather than a generic one.
    """

    status = serializers.ChoiceField(
        choices=(
            SchoolStaffMembershipStatus.ACTIVE,
            SchoolStaffMembershipStatus.SUSPENDED,
            SchoolStaffMembershipStatus.REVOKED,
        ),
    )


class SchoolStaffMembershipStatusSerializer(serializers.Serializer):
    """The membership status after a transition."""

    status = serializers.CharField()


class PermissionPairSerializer(serializers.Serializer):
    """One view/manage pair, drawn as a single three-state control."""

    key = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]
    viewKey = serializers.CharField()
    manageKey = serializers.CharField()


class PermissionFlagSerializer(serializers.Serializer):
    """A permission with no counterpart, drawn as a plain checkbox."""

    key = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]


class PermissionGroupSerializer(serializers.Serializer):
    key = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]
    pairs = PermissionPairSerializer(many=True)
    flags = PermissionFlagSerializer(many=True)


class PermissionImplicationSerializer(serializers.Serializer):
    """Access a key grants inside another group, shown so the card cannot lie."""

    when = serializers.CharField()
    group = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]
    via = serializers.CharField()


class PermissionCatalogBranchSerializer(serializers.Serializer):
    """A branch the access card can post someone to.

    Carried by the catalog, because the branch endpoint is gated on reading settings and somebody scoping a colleague would see the option with nothing to pick.
    """

    uuid = serializers.UUIDField()
    name = serializers.CharField()


class SchoolPermissionCatalogSerializer(serializers.Serializer):
    groups = PermissionGroupSerializer(many=True)
    implications = PermissionImplicationSerializer(many=True)
    branches = PermissionCatalogBranchSerializer(many=True)
