from rest_framework import serializers

from ...models import SchoolReview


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


__all__ = [
    "PublicReviewCategoryCountSerializer",
    "PublicReviewListResponseSerializer",
    "PublicReviewRatingCountSerializer",
    "PublicReviewSerializer",
    "PublicReviewSummarySerializer",
]
