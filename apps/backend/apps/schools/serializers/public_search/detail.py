from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from ...models import (
    DrivingSchool,
    SchoolReviewStatus,
    SchoolVehicle,
    SchoolVehicleStatus,
    polish_slugify,
)
from ...selectors.pass_rate import get_public_pass_rate
from ...selectors.services import user_has_school_course
from .common import build_public_school_location
from .list import PublicCourseOfferPreviewSerializer
from .reviews import PublicReviewSerializer
from .services import PublicSchoolServiceSerializer


class PublicVehicleSerializer(serializers.ModelSerializer):
    licenseCategory = serializers.CharField(source="license_category.code")

    class Meta:
        model = SchoolVehicle
        fields = ("uuid", "brand", "model", "year", "licenseCategory")


class PublicDrivingSchoolDetailSerializer(serializers.ModelSerializer):
    """The school as a visitor sees it, with no way off the platform.

    No phone, no e-mail and no website, a page that prints the same number making the other two pointless to hide, so contact runs through the inquiry form.
    """

    imageUrl = serializers.URLField(source="image_url", allow_blank=True)
    logoUrl = serializers.URLField(source="logo_url", allow_blank=True)
    rating = serializers.FloatField()
    reviewCount = serializers.IntegerField(source="review_count")
    passRate = serializers.SerializerMethodField()
    address = serializers.SerializerMethodField()
    openingHours = serializers.CharField(source="opening_hours", allow_blank=True)
    categories = serializers.SerializerMethodField()
    location = serializers.SerializerMethodField()
    vehicles = serializers.SerializerMethodField()
    reviews = serializers.SerializerMethodField()
    courses = serializers.SerializerMethodField()
    standaloneServices = serializers.SerializerMethodField()
    registryNumber = serializers.CharField(source="registry_number", allow_blank=True)
    registryAuthority = serializers.CharField(source="registry_authority", allow_blank=True)
    registryVerifiedAt = serializers.DateTimeField(source="registry_verified_at", allow_null=True)
    isRegistryVerified = serializers.BooleanField(source="is_registry_verified")
    citySlug = serializers.SerializerMethodField()

    class Meta:
        model = DrivingSchool
        fields = (
            "uuid",
            "name",
            "slug",
            "citySlug",
            "imageUrl",
            "logoUrl",
            "rating",
            "reviewCount",
            "passRate",
            "address",
            "city",
            "categories",
            "description",
            "openingHours",
            "location",
            "vehicles",
            "reviews",
            "courses",
            "standaloneServices",
            "registryNumber",
            "registryAuthority",
            "registryVerifiedAt",
            "isRegistryVerified",
        )

    def _active_offers(self, school):
        offers = getattr(school, "prefetched_active_offers", None)
        if offers is not None:
            return offers
        return school.course_offers.filter(
            is_active=True,
            accepts_enrollments=True,
            category__is_active=True,
        ).select_related("category")

    def get_passRate(self, school) -> float | None:
        return get_public_pass_rate(school)

    def get_address(self, school) -> str:
        return school.address or school.street

    def get_categories(self, school) -> list[str]:
        return [offer.category.code for offer in self._active_offers(school)]

    @extend_schema_field(serializers.DictField(allow_null=True))
    def get_location(self, school):
        return build_public_school_location(school)

    def get_citySlug(self, school) -> str:
        return polish_slugify(school.city)

    @extend_schema_field(PublicVehicleSerializer(many=True))
    def get_vehicles(self, school):
        vehicles = getattr(school, "prefetched_active_vehicles", None)
        if vehicles is None:
            vehicles = school.vehicles.filter(
                is_active=True,
                status=SchoolVehicleStatus.ACTIVE,
            ).select_related("license_category")
        return PublicVehicleSerializer(vehicles, many=True).data

    @extend_schema_field(PublicReviewSerializer(many=True))
    def get_reviews(self, school):
        reviews = getattr(school, "prefetched_public_reviews", None)
        if reviews is None:
            reviews = school.reviews.filter(
                status=SchoolReviewStatus.PUBLIC,
            ).select_related(
                "category"
            )[:5]
        return PublicReviewSerializer(reviews, many=True).data

    @extend_schema_field(PublicCourseOfferPreviewSerializer(many=True))
    def get_courses(self, school):
        return PublicCourseOfferPreviewSerializer(
            self._active_offers(school),
            many=True,
            context=self.context,
        ).data

    @extend_schema_field(PublicSchoolServiceSerializer(many=True))
    def get_standaloneServices(self, school):
        services = getattr(school, "prefetched_public_standalone_services", None)
        if services is None:
            services = (
                school.services.filter(
                    is_active=True,
                    available_standalone=True,
                )
                .prefetch_related("categories")
                .order_by("sort_order", "name")
            )
        request = self.context.get("request")
        user = getattr(request, "user", None)
        return PublicSchoolServiceSerializer(
            services,
            many=True,
            context={
                **self.context,
                "has_school_course": user_has_school_course(
                    user=user,
                    school=school,
                ),
            },
        ).data


__all__ = [
    "PublicDrivingSchoolDetailSerializer",
    "PublicSchoolServiceSerializer",
    "PublicVehicleSerializer",
]
