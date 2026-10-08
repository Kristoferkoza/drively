from rest_framework import serializers

from ...models import SchoolStaffMembershipAudit, SchoolStaffMembershipStatus
from ...presenters.users import get_user_display_name

_MEMBERSHIP_STATUS_LABELS = dict(SchoolStaffMembershipStatus.choices)


def _membership_status_label(value: str) -> str:
    """A status value's Polish label, or the raw value for an unknown one.

    A trail written under a status since renamed or dropped has to keep reading rather than raise.
    """
    if not value:
        return ""
    return _MEMBERSHIP_STATUS_LABELS.get(value, value)


class SchoolStaffMembershipAuditEntrySerializer(serializers.ModelSerializer):
    """One row of the accountability trail a staff card promises.

    Every pair travels on every entry although the model fills one, so the client never branches on ``action`` to parse and an empty pair reads as "" or null on the wire.
    """

    action = serializers.CharField()
    actionLabel = serializers.CharField(source="get_action_display")
    actorName = serializers.SerializerMethodField()
    fromStatus = serializers.CharField(source="from_status", allow_blank=True)
    fromStatusLabel = serializers.SerializerMethodField()
    toStatus = serializers.CharField(source="to_status", allow_blank=True)
    toStatusLabel = serializers.SerializerMethodField()
    fromPermissions = serializers.JSONField(source="from_permissions", allow_null=True)
    toPermissions = serializers.JSONField(source="to_permissions", allow_null=True)
    fromTeaching = serializers.JSONField(source="from_teaching", allow_null=True)
    toTeaching = serializers.JSONField(source="to_teaching", allow_null=True)
    reason = serializers.CharField(allow_blank=True)
    createdAt = serializers.DateTimeField(source="created_at")

    class Meta:
        model = SchoolStaffMembershipAudit
        fields = (
            "uuid",
            "action",
            "actionLabel",
            "actorName",
            "fromStatus",
            "fromStatusLabel",
            "toStatus",
            "toStatusLabel",
            "fromPermissions",
            "toPermissions",
            "fromTeaching",
            "toTeaching",
            "reason",
            "createdAt",
        )

    def get_actorName(self, entry) -> str:
        return get_user_display_name(entry.actor) if entry.actor_id else ""

    def get_fromStatusLabel(self, entry) -> str:
        return _membership_status_label(entry.from_status)

    def get_toStatusLabel(self, entry) -> str:
        return _membership_status_label(entry.to_status)


class SchoolStaffMembershipAuditListSerializer(serializers.Serializer):
    items = SchoolStaffMembershipAuditEntrySerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
