from rest_framework import serializers

from .document_templates import DocumentTemplateSerializer


class TheoryScheduleEntrySerializer(serializers.Serializer):
    sessionUuid = serializers.UUIDField()
    topic = serializers.CharField()
    location = serializers.CharField()
    startsAt = serializers.DateTimeField()
    endsAt = serializers.DateTimeField()
    durationMinutes = serializers.IntegerField(min_value=0)
    status = serializers.CharField()


class TheoryScheduleSummarySerializer(serializers.Serializer):
    totalCount = serializers.IntegerField(min_value=0)
    presentCount = serializers.IntegerField(min_value=0)
    attendancePercent = serializers.IntegerField(min_value=0)
    totalMinutes = serializers.IntegerField(min_value=0)
    theorySourceLabel = serializers.CharField(allow_blank=True)


class TheoryScheduleSerializer(serializers.Serializer):
    studentName = serializers.CharField()
    category = serializers.CharField()
    courseLabel = serializers.CharField(allow_blank=True)
    schoolName = serializers.CharField()
    startedAt = serializers.DateField(allow_null=True)
    template = DocumentTemplateSerializer()
    templateVersion = serializers.CharField()
    entries = TheoryScheduleEntrySerializer(many=True)
    summary = TheoryScheduleSummarySerializer()
