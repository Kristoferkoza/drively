"""How long the school makes people wait (L26-AN-10 slice 2/8, AN-006)."""

from rest_framework import serializers


class SlaMetricSerializer(serializers.Serializer):
    metric = serializers.CharField()
    label = serializers.CharField()
    startLabel = serializers.CharField()
    endLabel = serializers.CharField()
    # False for a wait the spec asks about that the product does not record. The
    # metric is still sent, because a report that quietly drops the question it
    # could not answer teaches the reader that everything asked was answered.
    isMeasurable = serializers.BooleanField()
    targetHours = serializers.IntegerField(allow_null=True)
    closedCount = serializers.IntegerField()
    medianHours = serializers.FloatField(allow_null=True)
    p90Hours = serializers.FloatField(allow_null=True)
    overTargetCount = serializers.IntegerField()
    # Intervals that started in the window and have not ended. Without these the
    # median would be computed over finished cases only, which is the most
    # flattering number an SLA report can produce.
    openCount = serializers.IntegerField()
    openOverdueCount = serializers.IntegerField()


class SchoolSlaSerializer(serializers.Serializer):
    windowDays = serializers.IntegerField()
    metrics = SlaMetricSerializer(many=True)
    isMeasured = serializers.BooleanField()
