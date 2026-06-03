from ..selectors.pass_rate import get_school_practical_exam_pass_rate

from .common import (
    DrivingSchool,
    SchoolCourseExtra,
    SchoolCourseOffer,
    SchoolInstructor,
    SchoolReview,
    SchoolReviewStatus,
    SchoolVehicle,
    SchoolVehicleStatus,
    build_eligibility,
    serializers,
    timezone,
)


def build_public_school_location(school):
    if not school.has_location:
        return None

    return {
        "latitude": float(school.latitude),
        "longitude": float(school.longitude),
        "googleMapsUrl": school.google_maps_url,
    }


def build_public_school_distance(school):
    distance_km = getattr(school, "distance_km", None)
    if distance_km is None:
        return None
    return round(distance_km, 1)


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
        request = self.context.get("request")
        birth_date = (
            request.user.birth_date
            if request and request.user.is_authenticated
            else None
        )
        return build_eligibility(
            offer.category,
            birth_date,
            today=timezone.localdate(),
        )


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


class PublicInstructorSerializer(serializers.ModelSerializer):
    avatarUrl = serializers.URLField(
        source="avatar_url", allow_blank=True, allow_null=True
    )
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


class PublicReviewSerializer(serializers.ModelSerializer):
    authorName = serializers.CharField(source="author_name")
    authorAvatarUrl = serializers.URLField(
        source="author_avatar_url", allow_blank=True, allow_null=True
    )
    category = serializers.CharField(source="category.code")
    categoryName = serializers.CharField(source="category.name")

    class Meta:
        model = SchoolReview
        fields = (
            "uuid",
            "authorName",
            "authorAvatarUrl",
            "category",
            "categoryName",
            "rating",
            "date",
            "comment",
        )

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["authorAvatarUrl"] = data["authorAvatarUrl"] or None
        return data


class PublicReviewRatingCountSerializer(serializers.Serializer):
    rating = serializers.IntegerField(min_value=1, max_value=5)
    count = serializers.IntegerField(min_value=0)


class PublicReviewCategoryCountSerializer(serializers.Serializer):
    code = serializers.CharField()
    name = serializers.CharField()
    count = serializers.IntegerField(min_value=0)


class PublicReviewSummarySerializer(serializers.Serializer):
    averageRating = serializers.FloatField()
    publicCount = serializers.IntegerField(min_value=0)
    ratingCounts = PublicReviewRatingCountSerializer(many=True)
    categoryCounts = PublicReviewCategoryCountSerializer(many=True)


class PublicReviewListResponseSerializer(serializers.Serializer):
    items = PublicReviewSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    summary = PublicReviewSummarySerializer()


class PublicDrivingSchoolDetailSerializer(serializers.ModelSerializer):
    imageUrl = serializers.URLField(source="image_url", allow_blank=True)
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
    registryNumber = serializers.CharField(source="registry_number", allow_blank=True)
    registryAuthority = serializers.CharField(
        source="registry_authority", allow_blank=True
    )
    registryVerifiedAt = serializers.DateTimeField(
        source="registry_verified_at", allow_null=True
    )
    isRegistryVerified = serializers.BooleanField(source="is_registry_verified")

    class Meta:
        model = DrivingSchool
        fields = (
            "uuid",
            "name",
            "imageUrl",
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
        ).select_related("category")[:5]
        return PublicReviewSerializer(reviews, many=True).data

    def get_courses(self, school):
        return PublicCourseOfferPreviewSerializer(
            self._active_offers(school),
            many=True,
            context=self.context,
        ).data


class PublicCourseExtraSerializer(serializers.ModelSerializer):
    class Meta:
        model = SchoolCourseExtra
        fields = ("uuid", "name", "description", "price")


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
            "courseExtras",
            "instructors",
            "requirements",
        )

    def get_courseExtras(self, offer):
        extras = offer.extras.filter(is_active=True)
        return PublicCourseExtraSerializer(extras, many=True).data

    def get_instructors(self, offer):
        instructors = [
            instructor
            for instructor in offer.school.instructors.filter(is_active=True)
            if offer.category.code in (instructor.categories or [])
        ]
        return PublicCourseInstructorSerializer(instructors, many=True).data

    def get_requirements(self, offer):
        request = self.context.get("request")
        birth_date = (
            request.user.birth_date
            if request and request.user.is_authenticated
            else None
        )
        return build_eligibility(
            offer.category,
            birth_date,
            today=timezone.localdate(),
        )
