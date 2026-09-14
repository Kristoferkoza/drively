from django.utils import timezone
from rest_framework import serializers

from apps.licensing.models import LicenseCategory

from ..models import CourseEnrollmentStatus, DrivingLessonStatus, SchoolReview, SchoolReviewStatus
from ..presenters.users import get_public_author_name


class SchoolReviewSerializer(serializers.ModelSerializer):
    authorName = serializers.CharField(source="author_name")
    authorAvatarUrl = serializers.URLField(
        source="author_avatar_url",
        allow_blank=True,
        allow_null=True,
    )
    category = serializers.CharField(source="category.code")
    categoryName = serializers.CharField(source="category.name")
    statusLabel = serializers.SerializerMethodField()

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
            "status",
            "statusLabel",
        )

    def get_statusLabel(self, instance) -> str:
        return instance.get_status_display()

    def to_representation(self, instance):
        data = super().to_representation(instance)
        data["authorAvatarUrl"] = data["authorAvatarUrl"] or None
        return data


class SchoolReviewRatingCountSerializer(serializers.Serializer):
    rating = serializers.IntegerField(min_value=1, max_value=5)
    count = serializers.IntegerField(min_value=0)


class SchoolReviewCategoryCountSerializer(serializers.Serializer):
    code = serializers.CharField()
    name = serializers.CharField()
    count = serializers.IntegerField(min_value=0)


class SchoolReviewSummarySerializer(serializers.Serializer):
    averageRating = serializers.FloatField()
    allCount = serializers.IntegerField(min_value=0)
    publicCount = serializers.IntegerField(min_value=0)
    hiddenCount = serializers.IntegerField(min_value=0)
    pendingCount = serializers.IntegerField(min_value=0)
    ratingCounts = SchoolReviewRatingCountSerializer(many=True)
    categoryCounts = SchoolReviewCategoryCountSerializer(many=True)


class SchoolReviewListResponseSerializer(serializers.Serializer):
    items = SchoolReviewSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    summary = SchoolReviewSummarySerializer()


class CourseReviewCreateSerializer(serializers.Serializer):
    rating = serializers.IntegerField(min_value=1, max_value=5)
    comment = serializers.CharField(
        allow_blank=True,
        max_length=2000,
        trim_whitespace=True,
    )

    default_error_messages = {
        "duplicate": "Opinia dla tego kursu została już dodana.",
        "too_early": (
            "Opinię możesz dodać po pierwszej zakończonej jeździe lub po zakończeniu kursu."
        ),
        "missing_category": "Nie można ustalić kategorii prawa jazdy dla tego kursu.",
    }

    def validate(self, attrs):
        enrollment = self.context["enrollment"]
        if SchoolReview.objects.filter(enrollment=enrollment).exists():
            self.fail("duplicate")

        has_completed_lesson = enrollment.driving_lessons.filter(
            status=DrivingLessonStatus.COMPLETED,
        ).exists()
        has_practice_progress = enrollment.practice_done > 0
        course_finished = enrollment.status == CourseEnrollmentStatus.INACTIVE
        if not (has_completed_lesson or has_practice_progress or course_finished):
            self.fail("too_early")

        return attrs

    def _get_category(self, enrollment):
        offer = getattr(enrollment, "course_offer", None)
        if offer is not None and getattr(offer, "category_id", None):
            return offer.category

        try:
            return LicenseCategory.objects.get(code=enrollment.category)
        except LicenseCategory.DoesNotExist:
            self.fail("missing_category")

    def create(self, validated_data):
        enrollment = self.context["enrollment"]
        user = self.context["request"].user
        return SchoolReview.objects.create(
            school=enrollment.school,
            enrollment=enrollment,
            author=user,
            author_name=get_public_author_name(user),
            author_avatar_url=getattr(user, "avatar_url", "") or "",
            category=self._get_category(enrollment),
            rating=validated_data["rating"],
            comment=validated_data.get("comment", ""),
            date=timezone.localdate(),
            status=SchoolReviewStatus.PUBLIC,
        )

    def to_representation(self, instance):
        return SchoolReviewSerializer(instance, context=self.context).data
