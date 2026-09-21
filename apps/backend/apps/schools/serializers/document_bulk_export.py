from rest_framework import serializers

from .completion_package import CompletionPackageDocumentSerializer


class BulkExportQuerySerializer(serializers.Serializer):
    closedFrom = serializers.DateField(required=False, allow_null=True)
    closedTo = serializers.DateField(required=False, allow_null=True)
    instructorUuid = serializers.UUIDField(required=False, allow_null=True)
    onlyClosed = serializers.BooleanField(required=False, default=True)
    readyOnly = serializers.BooleanField(required=False, default=False)
    preview = serializers.BooleanField(required=False, default=False)

    def validate(self, attrs):
        closed_from = attrs.get("closedFrom")
        closed_to = attrs.get("closedTo")
        if closed_from and closed_to and closed_to < closed_from:
            raise serializers.ValidationError(
                {"closedTo": "Koniec zakresu nie może być wcześniejszy niż początek."},
                code="closed_to_before_closed_from",
            )
        return attrs


class BulkExportCourseSerializer(serializers.Serializer):
    enrollmentUuid = serializers.UUIDField()
    studentName = serializers.CharField()
    closedAt = serializers.DateTimeField(allow_null=True)
    documentCount = serializers.IntegerField()
    # Absent on a preview, which reports counts only.
    documents = CompletionPackageDocumentSerializer(many=True, required=False)


class BulkExportSkippedSerializer(serializers.Serializer):
    enrollmentUuid = serializers.UUIDField()
    studentName = serializers.CharField()
    reason = serializers.CharField()


class BulkExportSerializer(serializers.Serializer):
    fileName = serializers.CharField()
    courseCount = serializers.IntegerField()
    documentCount = serializers.IntegerField()
    skippedCount = serializers.IntegerField()
    maxCourses = serializers.IntegerField()
    maxDownloadCourses = serializers.IntegerField()
    courses = BulkExportCourseSerializer(many=True)
    skipped = BulkExportSkippedSerializer(many=True)
