from rest_framework import serializers

from ..models import CourseClosureReason


class CourseClosureReasonOptionSerializer(serializers.Serializer):
    value = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]


class CourseClosureStateSerializer(serializers.Serializer):
    closedAt = serializers.DateTimeField(allow_null=True)
    closureReason = serializers.CharField(allow_blank=True)
    closureNote = serializers.CharField(allow_blank=True)
    closedByName = serializers.CharField(allow_blank=True)
    closedTheoryHours = serializers.IntegerField(allow_null=True)
    closedPracticeHours = serializers.CharField(allow_null=True)
    reasons = CourseClosureReasonOptionSerializer(many=True)


class CourseClosureWriteSerializer(serializers.Serializer):
    reason = serializers.ChoiceField(choices=CourseClosureReason.choices)
    note = serializers.CharField(max_length=255, allow_blank=True, required=False)
