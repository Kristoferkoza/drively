from rest_framework import serializers


class CompletionPackageDocumentSerializer(serializers.Serializer):
    key = serializers.CharField()
    title = serializers.CharField()
    available = serializers.BooleanField()
    reason = serializers.CharField(allow_blank=True)
    route = serializers.CharField(allow_blank=True)


class CompletionPackageSerializer(serializers.Serializer):
    closedAt = serializers.DateTimeField(allow_null=True)
    isClosed = serializers.BooleanField()
    documents = CompletionPackageDocumentSerializer(many=True)
    readyCount = serializers.IntegerField()
    totalCount = serializers.IntegerField()
