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
    dueDateOnly = serializers.BooleanField()
    # Nullable, because two event types have no date to point at: a course
    # without a start date and an enrolment without an assignment moment.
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
    # Present only on VEHICLE_DOCUMENT_EXPIRING: the subject is
    # a vehicle, which has no responsible person to carry it in the fields above.
    vehicle = OperationsInboxVehicleSerializer(allow_null=True)
    # Present only on documentation items, which open that lesson's documentation.
    lessonUuid = serializers.UUIDField(allow_null=True)


class OperationsInboxBucketCountSerializer(serializers.Serializer):
    bucket = serializers.CharField()
    count = serializers.IntegerField(min_value=0)


class OperationsInboxTypeCountSerializer(serializers.Serializer):
    eventType = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]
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
    # because they label the filter controls.
    totalCount = serializers.IntegerField(min_value=0)
    totalByBucket = OperationsInboxBucketCountSerializer(many=True)
