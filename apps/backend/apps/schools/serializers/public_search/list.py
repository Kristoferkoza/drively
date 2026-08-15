from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.licensing.serializers import LicenseEligibilitySerializer

from ...models import (
    CourseOfferPriceSource,
    DrivingSchool,
    SchoolCourseOffer,
    SchoolCourseTheoryOption,
    SchoolCourseVariant,
    polish_slugify,
)
from ...selectors.course_offers import get_seats_left
from ...selectors.pass_rate import (
    get_public_pass_rate,
    get_public_pass_rate_sample_size,
)
from ...services.offer_verification import is_offer_comparable
from .common import (
    build_public_offer_requirements,
    build_public_school_distance,
    build_public_school_location,
)


class NearestAvailabilitySerializer(serializers.Serializer):
    """The nearest free slot a school publishes, or nothing at all."""

    date = serializers.DateField()
    startsAt = serializers.CharField()
    scheduleUpdatedAt = serializers.DateTimeField(allow_null=True)


class PublicSchoolLocationSerializer(serializers.Serializer):
    latitude = serializers.FloatField()
    longitude = serializers.FloatField()
    googleMapsUrl = serializers.CharField()


class PublicCourseTheoryOptionSerializer(serializers.ModelSerializer):
    priceDelta = serializers.IntegerField(source="price_delta")
    isDefault = serializers.BooleanField(source="is_default")

    class Meta:
        model = SchoolCourseTheoryOption
        fields = (
            "uuid",
            "mode",
            "name",
            "description",
            "priceDelta",
            "isDefault",
        )


class PublicCourseVariantPreviewSerializer(serializers.ModelSerializer):
    variantType = serializers.CharField(source="variant_type")
    theoryHours = serializers.IntegerField(source="theory_hours")
    practiceHours = serializers.IntegerField(source="practice_hours")
    isDefault = serializers.BooleanField(source="is_default")
    acceptsEnrollments = serializers.BooleanField(source="accepts_enrollments")

    class Meta:
        model = SchoolCourseVariant
        fields = (
            "uuid",
            "variantType",
            "name",
            "description",
            "price",
            "theoryHours",
            "practiceHours",
            "isDefault",
            "acceptsEnrollments",
        )


class PublicCourseOfferPreviewSerializer(serializers.ModelSerializer):
    category = serializers.CharField(source="category.code")
    basePrice = serializers.IntegerField(source="base_price")
    theoryHours = serializers.IntegerField(source="theory_hours")
    practiceHours = serializers.IntegerField(source="practice_hours")
    installmentsAvailable = serializers.BooleanField(source="installments_available")
    requirements = serializers.SerializerMethodField()
    variants = serializers.SerializerMethodField()
    theoryOptions = serializers.SerializerMethodField()
    # L26-SUPPLY-03. An unverified offer is still shown - hiding a real school
    # over missing metadata is worse than showing it plainly - but the comparison
    # is only allowed to line up offers where this is true. `isComparable` is the
    # single answer that question has, so no consumer re-derives it from parts.
    isVerified = serializers.BooleanField(source="is_verified")
    verifiedAt = serializers.DateTimeField(source="verified_at", allow_null=True)
    priceSource = serializers.CharField(source="price_source", allow_blank=True)
    priceSourceLabel = serializers.SerializerMethodField()
    nextCourseStart = serializers.DateField(source="next_course_start", allow_null=True)
    scope = serializers.SerializerMethodField()
    isComparable = serializers.SerializerMethodField()
    # L26-MKT-04. `null` means the school never stated a capacity and must be
    # rendered as silence, not as a number and not as "unlimited".
    seatsLeft = serializers.SerializerMethodField()

    class Meta:
        model = SchoolCourseOffer
        fields = (
            "uuid",
            "category",
            "basePrice",
            "theoryHours",
            "practiceHours",
            "installmentsAvailable",
            "variants",
            "theoryOptions",
            "requirements",
            "isVerified",
            "verifiedAt",
            "priceSource",
            "priceSourceLabel",
            "nextCourseStart",
            "scope",
            "isComparable",
            "seatsLeft",
        )

    # Null means the school never stated a capacity (L26-MKT-04), so the schema
    # has to allow it or every silent offer breaks the client.
    @extend_schema_field(serializers.IntegerField(allow_null=True))
    def get_seatsLeft(self, offer):
        return get_seats_left(offer)

    @extend_schema_field(OpenApiTypes.STR)
    def get_priceSourceLabel(self, offer):
        if not offer.price_source:
            return ""
        return CourseOfferPriceSource(offer.price_source).label

    @extend_schema_field(serializers.ListField(child=serializers.DictField()))
    def get_scope(self, offer):
        # Only answered questions. An item nobody answered is absent, never
        # false: the discovery spec forbids treating "nobody said" as "not
        # included", and an empty list is the honest way to say it.
        return [
            {
                "item": scope.item,
                "itemLabel": scope.get_item_display(),
                "isIncluded": scope.is_included,
                "note": scope.note,
            }
            for scope in offer.scope_items.all()
        ]

    @extend_schema_field(OpenApiTypes.BOOL)
    def get_isComparable(self, offer):
        return is_offer_comparable(offer)

    @extend_schema_field(LicenseEligibilitySerializer)
    def get_requirements(self, offer):
        return build_public_offer_requirements(self, offer)

    @extend_schema_field(PublicCourseVariantPreviewSerializer(many=True))
    def get_variants(self, offer):
        # A filtered manager call ignores a prefetch, which is how this route
        # ended up asking the database twice per offer (L26-RUN-07). The
        # selector now hands the filtered rows over on an attribute, and the
        # query below is the fallback for callers that did not prefetch.
        variants = getattr(offer, "prefetched_active_variants", None)
        if variants is None:
            variants = offer.variants.filter(is_active=True, accepts_enrollments=True)
        return PublicCourseVariantPreviewSerializer(variants, many=True).data

    @extend_schema_field(PublicCourseTheoryOptionSerializer(many=True))
    def get_theoryOptions(self, offer):
        options = getattr(offer, "prefetched_active_theory_options", None)
        if options is None:
            options = offer.theory_options.filter(is_active=True)
        return PublicCourseTheoryOptionSerializer(options, many=True).data


class PublicDrivingSchoolSearchSerializer(serializers.ModelSerializer):
    imageUrl = serializers.URLField(source="image_url", allow_blank=True)
    logoUrl = serializers.URLField(source="logo_url", allow_blank=True)
    rating = serializers.FloatField()
    passRate = serializers.SerializerMethodField()
    address = serializers.SerializerMethodField()
    categories = serializers.SerializerMethodField()
    courses = serializers.SerializerMethodField()
    location = serializers.SerializerMethodField()
    distanceKm = serializers.SerializerMethodField()
    isRegistryVerified = serializers.BooleanField(source="is_registry_verified")
    citySlug = serializers.SerializerMethodField()
    nearestAvailability = serializers.SerializerMethodField()
    # `rating` above and `reviewCount` here are annotations now
    # (selectors/review_stats.py), so both have to stay declared: there is no
    # model field left for ModelSerializer to infer them from.
    reviewCount = serializers.IntegerField(source="review_count")
    passRateSampleSize = serializers.SerializerMethodField()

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
            "passRate",
            "address",
            "city",
            "categories",
            "courses",
            "location",
            "distanceKm",
            "isRegistryVerified",
            "nearestAvailability",
            "reviewCount",
            "passRateSampleSize",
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

    # Null below the k-anonymity threshold (L26-SEC-12).
    @extend_schema_field(serializers.IntegerField(allow_null=True))
    def get_passRateSampleSize(self, school):
        return get_public_pass_rate_sample_size(school)

    @extend_schema_field(serializers.IntegerField(allow_null=True))
    def get_passRate(self, school):
        return get_public_pass_rate(school)

    @extend_schema_field(OpenApiTypes.STR)
    def get_address(self, school):
        return school.address or school.street

    @extend_schema_field(serializers.ListField(child=serializers.CharField()))
    def get_categories(self, school):
        return [offer.category.code for offer in self._active_offers(school)]

    @extend_schema_field(PublicCourseOfferPreviewSerializer(many=True))
    def get_courses(self, school):
        return PublicCourseOfferPreviewSerializer(
            self._active_offers(school),
            many=True,
            context=self.context,
        ).data

    @extend_schema_field(PublicSchoolLocationSerializer(allow_null=True))
    def get_location(self, school):
        return build_public_school_location(school)

    # Null when the search had no reference point to measure from.
    @extend_schema_field(serializers.FloatField(allow_null=True))
    def get_distanceKm(self, school):
        return build_public_school_distance(school)

    @extend_schema_field(OpenApiTypes.STR)
    def get_citySlug(self, school):
        return polish_slugify(school.city)

    @extend_schema_field(NearestAvailabilitySerializer(allow_null=True))
    def get_nearestAvailability(self, school):
        """Nearest free lesson slot, or null when the school publishes none.

        Null is the normal answer, not an error: a school imported from the
        register has no Drively account and no calendar, and the client turns
        that into a contact route rather than a blank.
        """
        nearest = getattr(school, "nearest_availability", None)
        if not nearest:
            return None

        schedule_updated_at = nearest.get("schedule_updated_at")
        return {
            "date": nearest["date"].isoformat(),
            "startsAt": nearest["starts_at"].strftime("%H:%M"),
            "scheduleUpdatedAt": (schedule_updated_at.isoformat() if schedule_updated_at else None),
        }


class DrivingSchoolSearchResponseSerializer(serializers.Serializer):
    items = PublicDrivingSchoolSearchSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    # Set when the requested radius matched nothing and was ignored so the page
    # would not claim the city has no schools. The client must say it out loud -
    # results quietly outside the radius the learner set are a different lie.
    locationWidened = serializers.BooleanField(source="location_widened")


__all__ = [
    "DrivingSchoolSearchResponseSerializer",
    "PublicCourseOfferPreviewSerializer",
    "PublicCourseTheoryOptionSerializer",
    "PublicCourseVariantPreviewSerializer",
    "PublicDrivingSchoolSearchSerializer",
]


class PublicCityFeaturedSchoolSerializer(serializers.Serializer):
    name = serializers.CharField()
    slug = serializers.CharField()
    rating = serializers.FloatField()
    reviewCount = serializers.IntegerField()
    isRegistryVerified = serializers.BooleanField()


class PublicCitySerializer(serializers.Serializer):
    """One row of the city index the public landing pages are built from."""

    city = serializers.CharField()
    citySlug = serializers.CharField()
    schoolCount = serializers.IntegerField()
    lat = serializers.FloatField(allow_null=True)
    lng = serializers.FloatField(allow_null=True)
    featuredSchools = PublicCityFeaturedSchoolSerializer(many=True)


class PublicSitemapSchoolSerializer(serializers.Serializer):
    slug = serializers.CharField()
    citySlug = serializers.CharField()
    updatedAt = serializers.DateTimeField()


class PublicSitemapCourseOfferSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    schoolSlug = serializers.CharField()
    citySlug = serializers.CharField()
    updatedAt = serializers.DateTimeField()


class PublicSitemapCitySerializer(serializers.Serializer):
    citySlug = serializers.CharField()


class PublicSitemapSerializer(serializers.Serializer):
    """Everything the public sitemap has to list, with its last change date."""

    schools = PublicSitemapSchoolSerializer(many=True)
    courseOffers = PublicSitemapCourseOfferSerializer(many=True)
    cities = PublicSitemapCitySerializer(many=True)
