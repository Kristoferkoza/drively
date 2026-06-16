from ..common import (
    SchoolCourseExtra,
    SchoolCourseOffer,
    SchoolInstructor,
    SchoolServicePurchaseContext,
    serializers,
)
from .common import build_public_offer_requirements
from .list import PublicCourseVariantPreviewSerializer
from .services import PublicSchoolServiceSerializer, public_service_matches_category


class PublicCourseExtraSerializer(serializers.ModelSerializer):
    unitLabel = serializers.CharField(source="unit_label")
    minQuantity = serializers.IntegerField(source="min_quantity")
    maxQuantity = serializers.IntegerField(source="max_quantity")
    discountRules = serializers.JSONField(source="discount_rules")

    class Meta:
        model = SchoolCourseExtra
        fields = (
            "uuid",
            "name",
            "description",
            "price",
            "unitLabel",
            "minQuantity",
            "maxQuantity",
            "discountRules",
        )


class PublicCourseInstructorSerializer(serializers.ModelSerializer):
    avatarUrl = serializers.URLField(
        source="avatar_url", allow_blank=True, allow_null=True
    )
    rating = serializers.FloatField()

    class Meta:
        model = SchoolInstructor
        fields = ("uuid", "name", "avatarUrl", "rating", "categories")

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["avatarUrl"] = data["avatarUrl"] or None
        return data


class PublicCourseOfferDetailSerializer(serializers.ModelSerializer):
    name = serializers.CharField(source="display_name")
    category = serializers.CharField(source="category.code")
    theoryHours = serializers.IntegerField(source="theory_hours")
    practiceHours = serializers.IntegerField(source="practice_hours")
    price = serializers.IntegerField(source="base_price")
    schoolUuid = serializers.UUIDField(source="school.uuid")
    courseExtras = serializers.SerializerMethodField()
    serviceAddons = serializers.SerializerMethodField()
    variants = serializers.SerializerMethodField()
    instructors = serializers.SerializerMethodField()
    requirements = serializers.SerializerMethodField()

    class Meta:
        model = SchoolCourseOffer
        fields = (
            "uuid",
            "name",
            "category",
            "theoryHours",
            "practiceHours",
            "price",
            "schoolUuid",
            "variants",
            "courseExtras",
            "serviceAddons",
            "instructors",
            "requirements",
        )

    def get_courseExtras(self, offer):
        extras = offer.extras.filter(is_active=True)
        return PublicCourseExtraSerializer(extras, many=True).data

    def get_serviceAddons(self, offer):
        services = getattr(
            offer.school,
            "prefetched_public_course_addon_services",
            None,
        )
        if services is None:
            services = offer.school.services.filter(
                is_active=True,
                available_as_course_addon=True,
            ).prefetch_related("categories").order_by("sort_order", "name")

        matching_services = [
            service
            for service in services
            if public_service_matches_category(service, offer.category.code)
        ]
        return PublicSchoolServiceSerializer(
            matching_services,
            many=True,
            context={
                **self.context,
                "purchase_context": SchoolServicePurchaseContext.COURSE_ADDON,
            },
        ).data

    def get_variants(self, offer):
        variants = offer.variants.filter(is_active=True, accepts_enrollments=True)
        return PublicCourseVariantPreviewSerializer(variants, many=True).data

    def get_instructors(self, offer):
        instructors = [
            instructor
            for instructor in offer.school.instructors.filter(is_active=True)
            if offer.category.code in (instructor.categories or [])
        ]
        return PublicCourseInstructorSerializer(instructors, many=True).data

    def get_requirements(self, offer):
        return build_public_offer_requirements(self, offer)


__all__ = [
    "PublicCourseExtraSerializer",
    "PublicCourseInstructorSerializer",
    "PublicSchoolServiceSerializer",
    "PublicCourseOfferDetailSerializer",
]
