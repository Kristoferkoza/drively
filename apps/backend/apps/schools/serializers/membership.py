from rest_framework import serializers

from ..capabilities import resolve_capabilities
from ..models import SchoolStaffMembership
from ..modules import resolve_school_modules
from ..selectors.pass_rate import get_school_practical_exam_pass_rate
from ..selectors.review_stats import get_public_review_stats
from ..services.branches import get_creation_branch_choices
from .work_permissions import WorkPermissionsSerializerMixin


class ResolvedAuthorizationSerializerMixin(WorkPermissionsSerializerMixin):
    """Server-resolved session authorization (ABAC-01 slice 6, expand phase).

    Emits the derived authorization so that no client recomputes it from the raw
    ``permissions`` dict: the role attributes (``is_*``), the single role label,
    and the resolved capability set (``resolve_capabilities``). The web
    heuristic this once ran in parallel with is gone, so this is the only
    derivation left. Applied only to the member's OWN session serializers, not
    the staff roster.

    The three ``SerializerMethodField`` declarations live on each concrete
    serializer (DRF only collects declared fields from the serializer's own
    namespace, not a plain mixin's); this mixin carries the shared getters."""

    def get_capabilities(self, membership):
        return resolve_capabilities(membership.permissions)

    def get_modules(self, membership):
        return resolve_school_modules(membership.permissions)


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

    class Meta:
        model = SchoolStaffMembership
        fields = ("uuid", "slug", "name")


class WorkDayEntrySerializer(serializers.Serializer):
    """One school this person works at, and what they have on there today.

    Every count is about the asker: lessons they teach, documentation waiting on
    them, students assigned to them. Nothing here says what their position is
    called, because the home screen hides a sub-block whose number is zero and
    that is the whole difference between an instructor's day and an office
    member's.
    """

    schoolUuid = serializers.UUIDField(source="school_uuid")
    schoolSlug = serializers.CharField(source="school_slug")
    schoolName = serializers.CharField(source="school_name")
    lessonsToday = serializers.IntegerField(source="lessons_today", min_value=0)
    nextLessonAt = serializers.DateTimeField(source="next_lesson_at", allow_null=True)
    outstandingDocumentation = serializers.IntegerField(
        source="outstanding_documentation", min_value=0
    )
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
    # Replaces roleLabel/roleAttributes. Those were a role inferred from the
    # permission map, which is exactly what the panel stopped having; this is a
    # stored field and it answers the only question they were really asked,
    # namely how much of the school this person sees.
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
    # QA-30: the branches this member has to choose between when it enrols a
    # learner or plans a class; empty when the choice is not theirs to make.
    branchChoices = serializers.SerializerMethodField()
    # Replaces roleLabel/roleAttributes. Those were a role inferred from the
    # permission map, which is exactly what the panel stopped having; this is a
    # stored field and it answers the only question they were really asked,
    # namely how much of the school this person sees.
    dataScope = serializers.CharField(source="data_scope", read_only=True)
    capabilities = serializers.SerializerMethodField()
    modules = serializers.SerializerMethodField()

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
            "branchChoices",
        )

    def get_branchChoices(self, membership):
        return [
            {"uuid": str(branch.uuid), "name": branch.name}
            for branch in get_creation_branch_choices(membership)
        ]

    def get_passRate(self, membership):
        return get_school_practical_exam_pass_rate(membership.school)

    # One school per response here, so the two numbers are counted rather than
    # annotated; `get_public_review_stats` caches them on the school instance so
    # both fields cost one query together.
    def get_rating(self, membership):
        return get_public_review_stats(membership.school)[0]

    def get_reviewCount(self, membership):
        return get_public_review_stats(membership.school)[1]

    def get_website(self, membership):
        return membership.school.website or None

    def get_categories(self, membership):
        offers = membership.school.course_offers.filter(
            is_active=True,
            accepts_enrollments=True,
            category__is_active=True,
        ).select_related("category")
        return [offer.category.code for offer in offers]

    def get_location(self, membership):
        return build_membership_school_location(membership.school)
