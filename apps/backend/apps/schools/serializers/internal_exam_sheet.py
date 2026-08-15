from rest_framework import serializers


class InternalExamSheetSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    type = serializers.CharField()
    status = serializers.CharField()
    scheduledAt = serializers.DateTimeField(allow_null=True)
    theoryPoints = serializers.IntegerField(allow_null=True)
    practicePassed = serializers.BooleanField(allow_null=True)
    courseScope = serializers.CharField(allow_blank=True)
    remarks = serializers.CharField(allow_blank=True)
    resultNote = serializers.CharField(allow_blank=True)
    studentName = serializers.CharField()
    category = serializers.CharField()
    schoolName = serializers.CharField()
    examinerName = serializers.CharField(allow_blank=True)
    examinerSignedAt = serializers.DateTimeField(allow_null=True)
    studentSignedAt = serializers.DateTimeField(allow_null=True)
