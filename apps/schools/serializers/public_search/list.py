from ...selectors.pass_rate import get_school_practical_exam_pass_rate
from ..common import DrivingSchool, SchoolCourseOffer, serializers

from .common import (
    build_public_offer_requirements,
    build_public_school_distance,
    build_public_school_location,
)


class PublicCourseOfferPreviewSerializer(serializers.ModelSerializer):
    category = serializers.CharField(source="category.code")
    basePrice = serializers.IntegerField(source="base_price")
    theoryHours = serializers.IntegerField(source="theory_hours")
    practiceHours = serializers.IntegerField(source="practice_hours")
    installmentsAvailable = serializers.BooleanField(source="installments_available")
    requirements = serializers.SerializerMethodField()

    class Meta:
        model = SchoolCourseOffer
        fields = (
            "uuid",
            "category",
            "basePrice",
            "theoryHours",
            "practiceHours",
            "installmentsAvailable",
            "requirements",
        )

    def get_requirements(self, offer):
        return build_public_offer_requirements(self, offer)


class PublicDrivingSchoolSearchSerializer(serializers.ModelSerializer):
    imageUrl = serializers.URLField(source="image_url", allow_blank=True)
    rating = serializers.FloatField()
    passRate = serializers.SerializerMethodField()
    address = serializers.SerializerMethodField()
    categories = serializers.SerializerMethodField()
    courses = serializers.SerializerMethodField()
    location = serializers.SerializerMethodField()
    distanceKm = serializers.SerializerMethodField()
    isRegistryVerified = serializers.BooleanField(source="is_registry_verified")

    class Meta:
        model = DrivingSchool
        fields = (
            "uuid",
            "name",
            "imageUrl",
            "rating",
            "passRate",
            "address",
            "city",
            "categories",
            "courses",
            "location",
            "distanceKm",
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

    def get_passRate(self, school):
        return get_school_practical_exam_pass_rate(school)

    def get_address(self, school):
        return school.address or school.street

    def get_categories(self, school):
        return [offer.category.code for offer in self._active_offers(school)]

    def get_courses(self, school):
        return PublicCourseOfferPreviewSerializer(
            self._active_offers(school),
            many=True,
            context=self.context,
        ).data

    def get_location(self, school):
        return build_public_school_location(school)

    def get_distanceKm(self, school):
        return build_public_school_distance(school)


class DrivingSchoolSearchResponseSerializer(serializers.Serializer):
    items = PublicDrivingSchoolSearchSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)


__all__ = [
    "DrivingSchoolSearchResponseSerializer",
    "PublicCourseOfferPreviewSerializer",
    "PublicDrivingSchoolSearchSerializer",
]
