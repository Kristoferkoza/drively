"""The school's own discovery funnel."""

from rest_framework import serializers


class SchoolFunnelStepSerializer(serializers.Serializer):
    step = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]
    people = serializers.IntegerField()
    # null on the first step, and null rather than zero when the step above had
    # nobody: "0%" would claim a measured failure where there was no attempt.
    conversionFromPrevious = serializers.IntegerField(allow_null=True)


class SchoolFunnelSerializer(serializers.Serializer):
    windowDays = serializers.IntegerField()
    steps = SchoolFunnelStepSerializer(many=True)
    # False when nothing was recorded at all. Four zeros mean "nobody came";
    # this says "we have no answer yet", and the panel must not blur the two.
    isMeasured = serializers.BooleanField()
