"""What the cars did and which papers expire (L26-AN-10 slice 7/8, AN-014)."""

from rest_framework import serializers


class FleetVehicleSerializer(serializers.Serializer):
    vehicleUuid = serializers.CharField()
    vehicle = serializers.CharField()
    registrationNumber = serializers.CharField()
    status = serializers.CharField()
    category = serializers.CharField()
    lessonCount = serializers.IntegerField()
    hours = serializers.FloatField()


class FleetCategorySerializer(serializers.Serializer):
    category = serializers.CharField()
    lessonCount = serializers.IntegerField()
    hours = serializers.FloatField()


class FleetIdleVehicleSerializer(serializers.Serializer):
    vehicleUuid = serializers.CharField()
    vehicle = serializers.CharField()
    registrationNumber = serializers.CharField()
    status = serializers.CharField()


class FleetDocumentSerializer(serializers.Serializer):
    vehicleUuid = serializers.CharField()
    vehicle = serializers.CharField()
    registrationNumber = serializers.CharField()
    document = serializers.CharField()
    documentLabel = serializers.CharField()
    validUntil = serializers.DateField()
    # Negative when the paper has already lapsed, which is the case the panel
    # has to shout about rather than drop off the end of a forward-looking list.
    daysLeft = serializers.IntegerField()


class FleetUnmeasurableSerializer(serializers.Serializer):
    metric = serializers.CharField()
    label = serializers.CharField()
    reason = serializers.CharField()


class FleetReportSerializer(serializers.Serializer):
    windowDays = serializers.IntegerField()
    windowFrom = serializers.DateField()
    windowTo = serializers.DateField()
    vehicleCount = serializers.IntegerField()
    activeCount = serializers.IntegerField()
    # How many cars are off the road today. Deliberately not called downtime:
    # the product knows the state, never since when.
    inServiceCount = serializers.IntegerField()
    totalHours = serializers.FloatField()
    totalLessonCount = serializers.IntegerField()
    vehicles = FleetVehicleSerializer(many=True)
    byCategory = FleetCategorySerializer(many=True)
    idleVehicles = FleetIdleVehicleSerializer(many=True)
    expiringDocuments = FleetDocumentSerializer(many=True)
    unmeasurable = FleetUnmeasurableSerializer(many=True)
