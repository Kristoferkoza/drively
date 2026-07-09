from ..selectors.pass_rate import get_school_practical_exam_pass_rate
from .common import (
    SchoolStaffMembership,
    WorkPermissionsSerializerMixin,
    serializers,
)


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
    name = serializers.CharField(source="school.name")

    class Meta:
        model = SchoolStaffMembership
        fields = ("uuid", "name")


class DashboardNavStateSerializer(serializers.Serializer):
    hideLearningSection = serializers.BooleanField()
    unreadNotificationsCount = serializers.IntegerField(min_value=0)
    schools = DashboardNavSchoolSerializer(many=True)
    hasEnrollments = serializers.BooleanField()


class SchoolMembershipSerializer(
    WorkPermissionsSerializerMixin,
    serializers.ModelSerializer,
):
    uuid = serializers.UUIDField(source="school.uuid")
    schoolName = serializers.CharField(source="school.name")
    city = serializers.CharField(source="school.city")

    class Meta:
        model = SchoolStaffMembership
        fields = ("uuid", "schoolName", "city", "permissions")


class SchoolMembershipDetailSerializer(
    WorkPermissionsSerializerMixin,
    serializers.ModelSerializer,
):
    joinCode = serializers.CharField(source="school.join_code")
    uuid = serializers.UUIDField(source="school.uuid")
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
    rating = serializers.FloatField(source="school.rating")
    reviewCount = serializers.IntegerField(source="school.review_count")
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

    class Meta:
        model = SchoolStaffMembership
        fields = (
            "uuid",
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
        )

    def get_passRate(self, membership):
        return get_school_practical_exam_pass_rate(membership.school)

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
