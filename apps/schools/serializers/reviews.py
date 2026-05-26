from .common import SchoolReview, serializers


class SchoolReviewSerializer(serializers.ModelSerializer):
    authorName = serializers.CharField(source="author_name")
    authorAvatarUrl = serializers.URLField(
        source="author_avatar_url",
        allow_blank=True,
        allow_null=True,
    )
    category = serializers.CharField(source="category.code")
    categoryName = serializers.CharField(source="category.name")
    isPublic = serializers.BooleanField(source="is_public")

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
            "isPublic",
        )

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
    ratingCounts = SchoolReviewRatingCountSerializer(many=True)
    categoryCounts = SchoolReviewCategoryCountSerializer(many=True)


class SchoolReviewListResponseSerializer(serializers.Serializer):
    items = SchoolReviewSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    summary = SchoolReviewSummarySerializer()


class SchoolReviewVisibilityUpdateSerializer(serializers.Serializer):
    isPublic = serializers.BooleanField()

    def update(self, instance, validated_data):
        instance.is_public = validated_data["isPublic"]
        instance.save(update_fields=("is_public",))
        return instance

    def create(self, validated_data):
        raise NotImplementedError("School reviews cannot be created here.")
