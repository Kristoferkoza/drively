from .common import serializers


class OperationsInboxPersonSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    name = serializers.CharField()


class OperationsInboxOwnerSerializer(serializers.Serializer):
    membershipUuid = serializers.UUIDField()
    name = serializers.CharField()


class OperationsInboxItemSerializer(serializers.Serializer):
    id = serializers.CharField()
    eventType = serializers.CharField()
    bucket = serializers.CharField()
    urgent = serializers.BooleanField()
    dueAt = serializers.DateTimeField(allow_null=True)
    stateSince = serializers.DateTimeField()
    title = serializers.CharField()
    subjectType = serializers.CharField()
    subjectUuid = serializers.UUIDField()
    student = OperationsInboxPersonSerializer(allow_null=True)
    instructor = OperationsInboxPersonSerializer(allow_null=True)
    owner = OperationsInboxOwnerSerializer(allow_null=True)


class OperationsInboxBucketCountSerializer(serializers.Serializer):
    bucket = serializers.CharField()
    count = serializers.IntegerField(min_value=0)


class OperationsInboxTypeCountSerializer(serializers.Serializer):
    eventType = serializers.CharField()
    count = serializers.IntegerField(min_value=0)


class OperationsInboxCountsSerializer(serializers.Serializer):
    byBucket = OperationsInboxBucketCountSerializer(many=True)
    byType = OperationsInboxTypeCountSerializer(many=True)
    urgent = serializers.IntegerField(min_value=0)
    total = serializers.IntegerField(min_value=0)


class OperationsInboxResponseSerializer(serializers.Serializer):
    items = OperationsInboxItemSerializer(many=True)
    counts = OperationsInboxCountsSerializer()
    # Size of the filtered list before paging; ``counts`` stay unfiltered
    # because they label the filter controls (OPS-002).
    totalCount = serializers.IntegerField(min_value=0)
