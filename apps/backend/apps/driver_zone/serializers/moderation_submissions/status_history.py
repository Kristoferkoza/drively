from rest_framework import serializers

from apps.driver_zone.models import DriverZonePostStatusHistory


class DriverZonePostStatusHistorySerializer(serializers.ModelSerializer):
    oldStatus = serializers.CharField(source="old_status", allow_blank=True)
    oldStatusLabel = serializers.SerializerMethodField()
    newStatus = serializers.CharField(source="new_status")
    newStatusLabel = serializers.CharField(source="get_new_status_display")
    actorName = serializers.SerializerMethodField()
    rejectionReason = serializers.CharField(source="rejection_reason", allow_blank=True)
    rejectionReasonLabel = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = DriverZonePostStatusHistory
        fields = (
            "oldStatus",
            "oldStatusLabel",
            "newStatus",
            "newStatusLabel",
            "actorName",
            "note",
            "rejectionReason",
            "rejectionReasonLabel",
            "createdAt",
        )

    def get_oldStatusLabel(self, obj) -> str:
        return obj.get_old_status_display() if obj.old_status else ""

    def get_actorName(self, obj) -> str:
        if not obj.actor_id:
            return ""

        full_name = obj.actor.get_full_name()
        return full_name or obj.actor.email

    def get_rejectionReasonLabel(self, obj) -> str:
        return obj.get_rejection_reason_display() if obj.rejection_reason else ""
