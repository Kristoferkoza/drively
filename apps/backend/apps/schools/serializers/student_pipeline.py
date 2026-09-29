"""Where every course is standing, and for how long."""

from rest_framework import serializers


class StudentPipelineStageSerializer(serializers.Serializer):
    stage = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]
    count = serializers.IntegerField()
    # Null rather than zero when nothing here carries a start date: "we do not
    # know" and "they all arrived today" are different answers.
    medianDaysInStage = serializers.IntegerField(allow_null=True)
    # The product constant this stage is judged against, sent so the panel can
    # name it instead of hard-coding the same number a second time.
    overdueDays = serializers.IntegerField(allow_null=True)
    overdueCount = serializers.IntegerField()
    # How many of `count` carry a start date. The panel needs this to say that a
    # median covers part of the stage rather than all of it.
    measuredCount = serializers.IntegerField()


class StudentPipelineSerializer(serializers.Serializer):
    windowFrom = serializers.DateField()
    windowTo = serializers.DateField()
    stages = StudentPipelineStageSerializer(many=True)
    totalCount = serializers.IntegerField()
    # Always zero while the last stage matches everything. Sent anyway, because
    # a pipeline quietly losing rows is the failure worth seeing immediately.
    unclassifiedCount = serializers.IntegerField()
