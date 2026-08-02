from rest_framework import serializers


class LeakageReportWaitingMetricSerializer(serializers.Serializer):
    """A metric the schema cannot measure yet, named rather than omitted."""

    key = serializers.CharField()
    label = serializers.CharField()
    blockedBy = serializers.CharField()
    reason = serializers.CharField()


class LeakageReportSerializer(serializers.Serializer):
    """The internal leakage report (AN-08 slice 2), Drively team only.

    Declared for the same reason as everything else in L26-KON-02, even though
    no client consumes it: an endpoint that answers with a body the document
    does not describe is the thing the row removes, and "nobody reads it yet"
    is how that comes back.
    """

    sourceStructure = serializers.DictField()
    cancelAndRebook = serializers.ListField(child=serializers.DictField())
    panelOnlySchools = serializers.ListField(child=serializers.DictField())
    waitingMetrics = LeakageReportWaitingMetricSerializer(many=True)
