"""From an inquiry to the state exam, plus churn."""

from rest_framework import serializers


class TrainingFunnelStepSerializer(serializers.Serializer):
    step = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]
    people = serializers.IntegerField()
    # Whether this step follows the same people as the one below it. The inquiry
    # step does not - a lead has no account - and the panel has to be able to
    # say so instead of drawing it as one continuous funnel.
    isCohort = serializers.BooleanField()
    conversionFromPrevious = serializers.IntegerField(allow_null=True)


class TrainingFunnelChurnSerializer(serializers.Serializer):
    interrupted = serializers.IntegerField()
    # The actionable half: people who paid and never got behind the wheel.
    # Named so that no two capitals touch, the web client reading a run of them
    # as an acronym and spelling the key differently.
    interruptedBeforeFirstLesson = serializers.IntegerField()
    rate = serializers.IntegerField(allow_null=True)


class TrainingFunnelSerializer(serializers.Serializer):
    windowDays = serializers.IntegerField()
    steps = TrainingFunnelStepSerializer(many=True)
    churn = TrainingFunnelChurnSerializer()
    isMeasured = serializers.BooleanField()
