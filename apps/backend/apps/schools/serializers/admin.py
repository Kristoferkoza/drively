from rest_framework import serializers


class LeakageReportWaitingMetricSerializer(serializers.Serializer):
    """A metric the schema cannot measure yet, named rather than omitted."""

    key = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]
    blockedBy = serializers.CharField()
    reason = serializers.CharField()


class LeakageReportSerializer(serializers.Serializer):
    """The internal leakage report, Drively team only.

    Declared like every other admin surface although no client consumes it, because "nobody reads it yet" is how an undescribed response body comes back.
    """

    sourceStructure = serializers.DictField()
    cancelAndRebook = serializers.ListField(child=serializers.DictField())
    panelOnlySchools = serializers.ListField(child=serializers.DictField())
    waitingMetrics = LeakageReportWaitingMetricSerializer(many=True)
