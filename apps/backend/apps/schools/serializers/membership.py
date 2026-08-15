from rest_framework import serializers

from ..capabilities import resolve_capabilities
from ..models import SchoolStaffMembership
from ..modules import resolve_school_modules
from ..permissions import resolve_role_attributes, resolve_role_label
from ..selectors.pass_rate import get_school_practical_exam_pass_rate
from ..selectors.review_stats import get_public_review_stats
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

    def get_roleAttributes(self, membership):
        attributes = resolve_role_attributes(membership.permissions)
        return {
            "isOwner": attributes["is_owner"],
            "isManager": attributes["is_manager"],
            "isOffice": attributes["is_office"],
            "isInstructor": attributes["is_instructor"],
        }

    def get_roleLabel(self, membership):
        return resolve_role_label(membership.permissions)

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


class DashboardNavStateSerializer(serializers.Serializer):
    hideLearningSection = serializers.BooleanField()
    unreadNotificationsCount = serializers.IntegerField(min_value=0)
    schools = DashboardNavSchoolSerializer(many=True)
    hasEnrollments = serializers.BooleanField()


class SchoolMembershipSerializer(
    ResolvedAuthorizationSerializerMixin,
    serializers.ModelSerializer,
):
    uuid = serializers.UUIDField(source="school.uuid")
    slug = serializers.CharField(source="school.slug")
    schoolName = serializers.CharField(source="school.name")
    city = serializers.CharField(source="school.city")
    roleAttributes = serializers.SerializerMethodField()
    roleLabel = serializers.SerializerMethodField()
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
            "roleAttributes",
            "roleLabel",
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
    roleAttributes = serializers.SerializerMethodField()
    roleLabel = serializers.SerializerMethodField()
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
            "roleAttributes",
            "roleLabel",
            "capabilities",
            "modules",
        )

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
