from rest_framework import serializers


class SchoolStaffWorkloadRowSerializer(serializers.Serializer):
    uuid = serializers.UUIDField(source="membership.user.uuid")
    firstName = serializers.CharField(source="membership.user.first_name", allow_blank=True)
    lastName = serializers.CharField(source="membership.user.last_name", allow_blank=True)
    position = serializers.CharField(allow_blank=True, source="membership.position")
    categories = serializers.JSONField()
    queueCount = serializers.IntegerField(min_value=0)
    availableHours = serializers.FloatField(min_value=0)
    scheduledHours = serializers.FloatField(min_value=0)
    freeHours = serializers.FloatField(min_value=0)


class SchoolStaffWorkloadResponseSerializer(serializers.Serializer):
    weekStart = serializers.DateField()
    weekEnd = serializers.DateField()
    items = SchoolStaffWorkloadRowSerializer(many=True)
