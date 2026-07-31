"""From an inquiry to the state exam, plus churn (L26-AN-07)."""

from rest_framework import serializers


class TrainingFunnelStepSerializer(serializers.Serializer):
    step = serializers.CharField()
    label = serializers.CharField()
    people = serializers.IntegerField()
    # Whether this step follows the same people as the one below it. The inquiry
    # step does not - a lead has no account - and the panel has to be able to
    # say so instead of drawing it as one continuous funnel.
    isCohort = serializers.BooleanField()
    conversionFromPrevious = serializers.IntegerField(allow_null=True)


class TrainingFunnelChurnSerializer(serializers.Serializer):
    interrupted = serializers.IntegerField()
    # The actionable half: people who paid and never got behind the wheel.
    #
    # Named "before first lesson" rather than "without a lesson" for a reason
    # the wire cares about: the web client runs every response through
    # `camelcaseKeys`, which reads a run of capitals as an acronym, so
    # `interruptedWithoutALesson` arrived as `interruptedWithoutaLesson` and the
    # whole analytics page fell over. Two capitals never touch in this name.
    interruptedBeforeFirstLesson = serializers.IntegerField()
    rate = serializers.IntegerField(allow_null=True)


class TrainingFunnelSerializer(serializers.Serializer):
    windowDays = serializers.IntegerField()
    steps = TrainingFunnelStepSerializer(many=True)
    churn = TrainingFunnelChurnSerializer()
    isMeasured = serializers.BooleanField()
