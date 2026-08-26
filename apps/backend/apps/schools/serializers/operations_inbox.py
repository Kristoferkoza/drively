from rest_framework import serializers


class OperationsInboxPersonSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    name = serializers.CharField()


class OperationsInboxOwnerSerializer(serializers.Serializer):
    membershipUuid = serializers.UUIDField()
    name = serializers.CharField()


class OperationsInboxVehicleSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    brand = serializers.CharField()
    model = serializers.CharField()
    registrationNumber = serializers.CharField(allow_blank=True)


class OperationsInboxItemSerializer(serializers.Serializer):
    id = serializers.CharField()
    eventType = serializers.CharField()
    bucket = serializers.CharField()
    urgent = serializers.BooleanField()
    dueAt = serializers.DateTimeField(allow_null=True)
    # Nullable, because two event types genuinely have no date to point at:
    # a course with no start date has nothing to count the wait from, and an
    # enrolment with no assignment moment has no moment (L26-HYG-07). The web
    # schema already read it as nullable; this side raised instead of rendering.
    stateSince = serializers.DateTimeField(allow_null=True)
    title = serializers.CharField()
    subjectType = serializers.CharField()
    subjectUuid = serializers.UUIDField()
    # Present only where the item hangs off an enrolment. Every write in this
    # domain is addressed through the enrolment, so a client offering a one-tap
    # action needs this to know whether the action is even reachable.
    enrollmentUuid = serializers.UUIDField(allow_null=True)
    student = OperationsInboxPersonSerializer(allow_null=True)
    instructor = OperationsInboxPersonSerializer(allow_null=True)
    owner = OperationsInboxOwnerSerializer(allow_null=True)
    # Present only on VEHICLE_DOCUMENT_EXPIRING (QA-MOBILE-019): the subject is
    # a vehicle, which has no responsible person to carry it in the fields above.
    vehicle = OperationsInboxVehicleSerializer(allow_null=True)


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
