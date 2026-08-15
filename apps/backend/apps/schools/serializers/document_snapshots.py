from rest_framework import serializers


class DocumentSnapshotSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    kind = serializers.CharField()
    templateVersion = serializers.CharField(allow_blank=True)
    payloadHash = serializers.CharField()
    createdAt = serializers.DateTimeField()
    createdByName = serializers.CharField(allow_blank=True)


class DocumentHistorySerializer(serializers.Serializer):
    entries = DocumentSnapshotSerializer(many=True)
