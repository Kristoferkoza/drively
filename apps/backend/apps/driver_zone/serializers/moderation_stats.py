from rest_framework import serializers


class DriverZoneModerationStatsBreakdownItemSerializer(serializers.Serializer):
    value = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]
    count = serializers.IntegerField(min_value=0)


class DriverZoneModerationStatsSerializer(serializers.Serializer):
    pendingSubmissionsCount = serializers.IntegerField(
        source="pending_submissions_count",
        min_value=0,
    )
    changesRequestedCount = serializers.IntegerField(
        source="changes_requested_count",
        min_value=0,
    )
    publishedLast7DaysCount = serializers.IntegerField(
        source="published_last_7_days_count",
        min_value=0,
    )
    rejectedLast7DaysCount = serializers.IntegerField(
        source="rejected_last_7_days_count",
        min_value=0,
    )
    archivedLast7DaysCount = serializers.IntegerField(
        source="archived_last_7_days_count",
        min_value=0,
    )
    averageReviewHours = serializers.FloatField(
        source="average_review_hours",
        allow_null=True,
    )
    oldestPendingSubmissionCreatedAt = serializers.DateTimeField(
        source="oldest_pending_submission_created_at",
        allow_null=True,
    )
    pendingByKind = DriverZoneModerationStatsBreakdownItemSerializer(
        source="pending_by_kind",
        many=True,
    )
    rejectionReasons = DriverZoneModerationStatsBreakdownItemSerializer(
        source="rejection_reasons",
        many=True,
    )
