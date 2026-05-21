from django.utils import timezone
from rest_framework import serializers

from apps.licensing.services import build_eligibility

from .constants import WORK_PERMISSION_LABELS
from .models import (
    CourseEnrollment,
    DrivingSchool,
    SchoolCourseExtra,
    SchoolCourseOffer,
    SchoolInstructor,
    SchoolReview,
    SchoolStaffMembership,
    SchoolVehicle,
)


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


class SchoolMembershipSerializer(serializers.ModelSerializer):
    uuid = serializers.UUIDField(source="school.uuid")
    schoolName = serializers.CharField(source="school.name")
    city = serializers.CharField(source="school.city")
    permissions = serializers.JSONField()

    class Meta:
        model = SchoolStaffMembership
        fields = ("uuid", "schoolName", "city", "permissions")


class SchoolMembershipDetailSerializer(serializers.ModelSerializer):
    uuid = serializers.UUIDField(source="school.uuid")
    schoolName = serializers.CharField(source="school.name")
    city = serializers.CharField(source="school.city")
    street = serializers.CharField(source="school.street")
    postalCode = serializers.CharField(source="school.postal_code")
    phone = serializers.CharField(source="school.phone")
    email = serializers.EmailField(source="school.email")
    permissions = serializers.JSONField()

    class Meta:
        model = SchoolStaffMembership
        fields = (
            "uuid",
            "schoolName",
            "city",
            "street",
            "postalCode",
            "phone",
            "email",
            "permissions",
        )


class CourseEnrollmentSerializer(serializers.ModelSerializer):
    courseLabel = serializers.CharField(source="course_label", allow_blank=True)
    startedAt = serializers.DateField(source="started_at")
    lastLessonAt = serializers.DateTimeField(source="last_lesson_at", allow_null=True)
    nextLessonAt = serializers.DateTimeField(source="next_lesson_at", allow_null=True)
    school = serializers.SerializerMethodField()
    instructor = serializers.SerializerMethodField()
    progress = serializers.SerializerMethodField()

    class Meta:
        model = CourseEnrollment
        fields = (
            "uuid",
            "category",
            "courseLabel",
            "status",
            "school",
            "instructor",
            "startedAt",
            "lastLessonAt",
            "nextLessonAt",
            "progress",
        )

    def get_school(self, enrollment):
        return {
            "name": enrollment.school.name,
            "city": enrollment.school.city,
        }

    def get_instructor(self, enrollment):
        return {
            "name": enrollment.instructor_name or "Instruktor nieprzypisany",
            "phone": enrollment.instructor_phone or None,
        }

    def get_progress(self, enrollment):
        return {
            "theory": {
                "done": enrollment.theory_done,
                "required": enrollment.theory_required,
            },
            "firstAid": {
                "done": enrollment.first_aid_done,
                "required": enrollment.first_aid_required,
            },
            "practice": {
                "done": enrollment.practice_done,
                "required": enrollment.practice_required,
            },
        }


class InstructorAffiliationSerializer(serializers.ModelSerializer):
    uuid = serializers.UUIDField(source="school.uuid")
    name = serializers.CharField(source="school.name")
    city = serializers.CharField(source="school.city")
    activeStudents = serializers.IntegerField(source="active_students_count")
    nextLessonAt = serializers.DateTimeField(source="next_lesson_at", allow_null=True)
    permissions = serializers.SerializerMethodField()

    class Meta:
        model = SchoolStaffMembership
        fields = (
            "uuid",
            "name",
            "city",
            "categories",
            "activeStudents",
            "nextLessonAt",
            "permissions",
        )

    def get_permissions(self, membership):
        return [
            label
            for key, label in WORK_PERMISSION_LABELS.items()
            if membership.permissions.get(key) is True
        ]


class UserConnectionsSerializer(serializers.Serializer):
    studentCourses = CourseEnrollmentSerializer(many=True)
    instructorAffiliations = InstructorAffiliationSerializer(many=True)


class PublicCourseOfferPreviewSerializer(serializers.ModelSerializer):
    category = serializers.CharField(source="category.code")
    basePrice = serializers.IntegerField(source="base_price")
    theoryHours = serializers.IntegerField(source="theory_hours")
    practiceHours = serializers.IntegerField(source="practice_hours")
    installmentsAvailable = serializers.BooleanField(source="installments_available")

    class Meta:
        model = SchoolCourseOffer
        fields = (
            "uuid",
            "category",
            "basePrice",
            "theoryHours",
            "practiceHours",
            "installmentsAvailable",
        )


class PublicDrivingSchoolSearchSerializer(serializers.ModelSerializer):
    imageUrl = serializers.URLField(source="image_url", allow_blank=True)
    rating = serializers.FloatField()
    passRate = serializers.IntegerField(source="pass_rate")
    address = serializers.SerializerMethodField()
    categories = serializers.SerializerMethodField()
    courses = serializers.SerializerMethodField()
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

    def get_address(self, school):
        return school.address or school.street

    def get_categories(self, school):
        return [offer.category.code for offer in self._active_offers(school)]

    def get_courses(self, school):
        return PublicCourseOfferPreviewSerializer(self._active_offers(school), many=True).data


class DrivingSchoolSearchResponseSerializer(serializers.Serializer):
    items = PublicDrivingSchoolSearchSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)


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


class PublicReviewSerializer(serializers.ModelSerializer):
    authorName = serializers.CharField(source="author_name")
    authorAvatarUrl = serializers.URLField(source="author_avatar_url", allow_blank=True, allow_null=True)
    category = serializers.CharField(source="category.code")

    class Meta:
        model = SchoolReview
        fields = ("uuid", "authorName", "authorAvatarUrl", "category", "rating", "date", "comment")

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["authorAvatarUrl"] = data["authorAvatarUrl"] or None
        return data


class PublicDrivingSchoolDetailSerializer(serializers.ModelSerializer):
    imageUrl = serializers.URLField(source="image_url", allow_blank=True)
    rating = serializers.FloatField()
    reviewCount = serializers.IntegerField(source="review_count")
    passRate = serializers.IntegerField(source="pass_rate")
    address = serializers.SerializerMethodField()
    website = serializers.SerializerMethodField()
    openingHours = serializers.CharField(source="opening_hours", allow_blank=True)
    categories = serializers.SerializerMethodField()
    instructors = serializers.SerializerMethodField()
    vehicles = serializers.SerializerMethodField()
    reviews = serializers.SerializerMethodField()
    courses = serializers.SerializerMethodField()
    registryNumber = serializers.CharField(source="registry_number", allow_blank=True)
    registryAuthority = serializers.CharField(source="registry_authority", allow_blank=True)
    registryVerifiedAt = serializers.DateTimeField(source="registry_verified_at", allow_null=True)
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

    def get_address(self, school):
        return school.address or school.street

    def get_website(self, school):
        return school.website or None

    def get_categories(self, school):
        return [offer.category.code for offer in self._active_offers(school)]

    def get_instructors(self, school):
        instructors = school.instructors.filter(is_active=True)
        return PublicInstructorSerializer(instructors, many=True).data

    def get_vehicles(self, school):
        vehicles = school.vehicles.filter(is_active=True).select_related("license_category")
        return PublicVehicleSerializer(vehicles, many=True).data

    def get_reviews(self, school):
        reviews = school.reviews.filter(is_public=True).select_related("category")[:5]
        return PublicReviewSerializer(reviews, many=True).data

    def get_courses(self, school):
        return PublicCourseOfferPreviewSerializer(self._active_offers(school), many=True).data


class PublicCourseExtraSerializer(serializers.ModelSerializer):
    class Meta:
        model = SchoolCourseExtra
        fields = ("uuid", "name", "description", "price")


class PublicCourseInstructorSerializer(serializers.ModelSerializer):
    avatarUrl = serializers.URLField(source="avatar_url", allow_blank=True, allow_null=True)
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
        birth_date = request.user.birth_date if request and request.user.is_authenticated else None
        return build_eligibility(
            offer.category,
            birth_date,
            today=timezone.localdate(),
        )
