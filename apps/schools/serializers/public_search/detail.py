from ...models import polish_slugify
from ...selectors.pass_rate import get_school_practical_exam_pass_rate
from ...selectors.services import user_has_school_course
from ..common import (
    DrivingSchool,
    SchoolInstructor,
    SchoolReviewStatus,
    SchoolVehicle,
    SchoolVehicleStatus,
    serializers,
)
from .common import build_public_school_location
from .list import PublicCourseOfferPreviewSerializer
from .reviews import PublicReviewSerializer
from .services import PublicSchoolServiceSerializer


class PublicInstructorSerializer(serializers.ModelSerializer):
    avatarUrl = serializers.URLField(source="avatar_url", allow_blank=True, allow_null=True)
    rating = serializers.FloatField()
    experience = serializers.IntegerField(source="experience_years")

    class Meta:
        model = SchoolInstructor
        fields = ("uuid", "name", "avatarUrl", "rating", "experience", "categories")

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["avatarUrl"] = data["avatarUrl"] or None
        return data


class PublicVehicleSerializer(serializers.ModelSerializer):
    licenseCategory = serializers.CharField(source="license_category.code")

    class Meta:
        model = SchoolVehicle
        fields = ("uuid", "brand", "model", "year", "licenseCategory")


class PublicDrivingSchoolDetailSerializer(serializers.ModelSerializer):
    imageUrl = serializers.URLField(source="image_url", allow_blank=True)
    logoUrl = serializers.URLField(source="logo_url", allow_blank=True)
    rating = serializers.FloatField()
    reviewCount = serializers.IntegerField(source="review_count")
    passRate = serializers.SerializerMethodField()
    address = serializers.SerializerMethodField()
    website = serializers.SerializerMethodField()
    openingHours = serializers.CharField(source="opening_hours", allow_blank=True)
    categories = serializers.SerializerMethodField()
    location = serializers.SerializerMethodField()
    instructors = serializers.SerializerMethodField()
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
            "phone",
            "email",
            "website",
            "openingHours",
            "location",
            "instructors",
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
        return school.course_offers.filter(
            is_active=True,
            accepts_enrollments=True,
            category__is_active=True,
        ).select_related("category")

    def get_passRate(self, school):
        return get_school_practical_exam_pass_rate(school)

    def get_address(self, school):
        return school.address or school.street

    def get_website(self, school):
        return school.website or None

    def get_categories(self, school):
        return [offer.category.code for offer in self._active_offers(school)]

    def get_location(self, school):
        return build_public_school_location(school)

    def get_citySlug(self, school):
        return polish_slugify(school.city)

    def get_instructors(self, school):
        instructors = school.instructors.filter(is_active=True)
        return PublicInstructorSerializer(instructors, many=True).data

    def get_vehicles(self, school):
        vehicles = school.vehicles.filter(
            is_active=True,
            status=SchoolVehicleStatus.ACTIVE,
        ).select_related("license_category")
        return PublicVehicleSerializer(vehicles, many=True).data

    def get_reviews(self, school):
        reviews = school.reviews.filter(
            status=SchoolReviewStatus.PUBLIC,
        ).select_related(
            "category"
        )[:5]
        return PublicReviewSerializer(reviews, many=True).data

    def get_courses(self, school):
        return PublicCourseOfferPreviewSerializer(
            self._active_offers(school),
            many=True,
            context=self.context,
        ).data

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
    "PublicInstructorSerializer",
    "PublicSchoolServiceSerializer",
    "PublicVehicleSerializer",
]
