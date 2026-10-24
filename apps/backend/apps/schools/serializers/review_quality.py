"""How the school's reviews are moving."""

from rest_framework import serializers


class ReviewTrendPointSerializer(serializers.Serializer):
    month = serializers.CharField()
    reviewCount = serializers.IntegerField()
    # A month without a public review has no average, which zero would misstate.
    averageRating = serializers.FloatField(allow_null=True)


class ReviewCountPointSerializer(serializers.Serializer):
    month = serializers.CharField()
    reviewCount = serializers.IntegerField()


class ReviewCategoryQualitySerializer(serializers.Serializer):
    category = serializers.CharField()
    categoryName = serializers.CharField()
    reviewCount = serializers.IntegerField()
    averageRating = serializers.FloatField()


class ReviewUnmeasurableSerializer(serializers.Serializer):
    metric = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]
    reason = serializers.CharField()


class ReviewQualitySerializer(serializers.Serializer):
    windowFrom = serializers.DateField()
    windowTo = serializers.DateField()
    # Public reviews only, matching the average the reviews page already shows.
    # Each point carries its own sample size, because an average over two
    # reviews and one over sixty deserve different trust.
    trend = ReviewTrendPointSerializer(many=True)
    newReviews = ReviewCountPointSerializer(many=True)
    reviewCount = serializers.IntegerField()
    withCommentCount = serializers.IntegerField()
    commentShare = serializers.IntegerField(allow_null=True)
    byCategory = ReviewCategoryQualitySerializer(many=True)
    # The two things the spec asks for that the product does not record. Sent
    # rather than omitted, so the panel can say which questions it is not
    # answering.
    unmeasurable = ReviewUnmeasurableSerializer(many=True)
