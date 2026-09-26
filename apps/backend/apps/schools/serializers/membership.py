from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from ..capabilities import can_open_school_wide_documents, resolve_capabilities
from ..models import SchoolStaffMembership
from ..modules import resolve_school_modules
from ..selectors.pass_rate import get_school_practical_exam_pass_rate
from ..selectors.review_stats import get_public_review_stats
from ..services.branches import get_creation_branch_choices
from .work_permissions import WorkPermissionsSerializerMixin


class ResolvedAuthorizationSerializerMixin(WorkPermissionsSerializerMixin):
    """Server-resolved session authorization, so no client derives its own.

    The declarations live on each concrete serializer, DRF collecting fields from the serializer's own namespace rather than a plain mixin's, and this carries the shared getters.
    """

    @extend_schema_field(serializers.DictField())
    def get_capabilities(self, membership):
        return resolve_capabilities(membership.permissions)

    @extend_schema_field(serializers.ListField(child=serializers.DictField()))
    def get_modules(self, membership):
        return resolve_school_modules(membership.permissions)

    def get_canOpenSchoolWideDocuments(self, membership) -> bool:
        return can_open_school_wide_documents(membership)


def build_membership_school_location(school):
    if not school.has_location:
        return None

    return {
        "latitude": float(school.latitude),
        "longitude": float(school.longitude),
        "googleMapsUrl": school.google_maps_url,
    }


class DashboardNavSchoolSerializer(serializers.ModelSerializer):
    uuid = serializers.UUIDField(source="school.uuid")
    slug = serializers.CharField(source="school.slug")
    name = serializers.CharField(source="school.name")
    # The panel's school switcher labels every entry with the reach that
    # membership has. Without it here the switcher had to fetch the full
    # membership list as well, so one panel route asked two endpoints for the
    # same schools. It is the membership's own field, not the school's.
    dataScope = serializers.CharField(source="data_scope")

    class Meta:
        model = SchoolStaffMembership
        fields = ("uuid", "slug", "name", "dataScope")


class WorkDayEntrySerializer(serializers.Serializer):
    """One school this person works at, and what they have on there today.

    Every count is about the asker and nothing names their position, the home screen hiding a block whose number is zero.
    """

    schoolUuid = serializers.UUIDField(source="school_uuid")
    schoolSlug = serializers.CharField(source="school_slug")
    schoolName = serializers.CharField(source="school_name")
    lessonsToday = serializers.IntegerField(source="lessons_today", min_value=0)
    nextLessonAt = serializers.DateTimeField(source="next_lesson_at", allow_null=True)
    outstandingDocumentation = serializers.IntegerField(
        source="outstanding_documentation", min_value=0
    )
    overdueDocumentation = serializers.IntegerField(source="overdue_documentation", min_value=0)
    activeStudents = serializers.IntegerField(source="active_students", min_value=0)


class DashboardNavStateSerializer(serializers.Serializer):
    hideLearningSection = serializers.BooleanField()
    unreadNotificationsCount = serializers.IntegerField(min_value=0)
    schools = DashboardNavSchoolSerializer(many=True)
    hasEnrollments = serializers.BooleanField()
    hasTheoryActivity = serializers.BooleanField()


class SchoolMembershipSerializer(
    ResolvedAuthorizationSerializerMixin,
    serializers.ModelSerializer,
):
    uuid = serializers.UUIDField(source="school.uuid")
    slug = serializers.CharField(source="school.slug")
    schoolName = serializers.CharField(source="school.name")
    city = serializers.CharField(source="school.city")
    # A stored field rather than a role inferred from the permission map, and
    # it answers the only question that role was ever asked: how much of the
    # school this person sees.
    dataScope = serializers.CharField(source="data_scope", read_only=True)
    capabilities = serializers.SerializerMethodField()
    modules = serializers.SerializerMethodField()

    class Meta:
        model = SchoolStaffMembership
        fields = (
            "uuid",
            "slug",
            "schoolName",
            "city",
            "permissions",
            "dataScope",
            "capabilities",
            "modules",
        )


class SchoolMembershipDetailSerializer(
    ResolvedAuthorizationSerializerMixin,
    serializers.ModelSerializer,
):
    joinCode = serializers.CharField(source="school.join_code")
    uuid = serializers.UUIDField(source="school.uuid")
    slug = serializers.CharField(source="school.slug")
    schoolName = serializers.CharField(source="school.name")
    description = serializers.CharField(source="school.description", allow_blank=True)
    city = serializers.CharField(source="school.city")
    street = serializers.CharField(source="school.street", allow_blank=True)
    postalCode = serializers.CharField(source="school.postal_code", allow_blank=True)
    phone = serializers.CharField(source="school.phone", allow_blank=True)
    email = serializers.EmailField(source="school.email", allow_blank=True)
    website = serializers.SerializerMethodField()
    imageUrl = serializers.URLField(source="school.image_url", allow_blank=True)
    logoUrl = serializers.URLField(source="school.logo_url", allow_blank=True)
    openingHours = serializers.CharField(
        source="school.opening_hours",
        allow_blank=True,
    )
    rating = serializers.SerializerMethodField()
    reviewCount = serializers.SerializerMethodField()
    passRate = serializers.SerializerMethodField()
    categories = serializers.SerializerMethodField()
    location = serializers.SerializerMethodField()
    registryNumber = serializers.CharField(
        source="school.registry_number",
        allow_blank=True,
    )
    registryAuthority = serializers.CharField(
        source="school.registry_authority",
        allow_blank=True,
    )
    registryVerifiedAt = serializers.DateTimeField(
        source="school.registry_verified_at",
        allow_null=True,
    )
    isRegistryVerified = serializers.BooleanField(source="school.is_registry_verified")
    # the branches this member has to choose between when it enrols a
    # learner or plans a class; empty when the choice is not theirs to make.
    branchChoices = serializers.SerializerMethodField()
    # A stored field rather than a role inferred from the permission map, and
    # it answers the only question that role was ever asked: how much of the
    # school this person sees.
    dataScope = serializers.CharField(source="data_scope", read_only=True)
    capabilities = serializers.SerializerMethodField()
    modules = serializers.SerializerMethodField()
    # The register and authority-report gate, resolved here so the panel reads it.
    canOpenSchoolWideDocuments = serializers.SerializerMethodField()

    class Meta:
        model = SchoolStaffMembership
        fields = (
            "uuid",
            "slug",
            "schoolName",
            "description",
            "city",
            "street",
            "postalCode",
            "phone",
            "email",
            "website",
            "imageUrl",
            "logoUrl",
            "openingHours",
            "rating",
            "reviewCount",
            "passRate",
            "categories",
            "location",
            "registryNumber",
            "registryAuthority",
            "registryVerifiedAt",
            "isRegistryVerified",
            "joinCode",
            "permissions",
            "dataScope",
            "capabilities",
            "modules",
            "canOpenSchoolWideDocuments",
            "branchChoices",
        )

    @extend_schema_field(serializers.ListField(child=serializers.DictField()))
    def get_branchChoices(self, membership):
        return [
            {"uuid": str(branch.uuid), "name": branch.name}
            for branch in get_creation_branch_choices(membership)
        ]

    def get_passRate(self, membership) -> float | None:
        return get_school_practical_exam_pass_rate(membership.school)

    # One school per response here, so the two numbers are counted rather than
    # annotated; `get_public_review_stats` caches them on the school instance so
    # both fields cost one query together.
    def get_rating(self, membership) -> float | None:
        return get_public_review_stats(membership.school)[0]

    def get_reviewCount(self, membership) -> int:
        return get_public_review_stats(membership.school)[1]

    def get_website(self, membership) -> str | None:
        return membership.school.website or None

    def get_categories(self, membership) -> list[str]:
        offers = membership.school.course_offers.filter(
            is_active=True,
            accepts_enrollments=True,
            category__is_active=True,
        ).select_related("category")
        return [offer.category.code for offer in offers]

    @extend_schema_field(serializers.DictField(allow_null=True))
    def get_location(self, membership):
        return build_membership_school_location(membership.school)
