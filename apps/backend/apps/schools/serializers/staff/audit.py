from rest_framework import serializers

from ...models import SchoolStaffMembershipAudit, SchoolStaffMembershipStatus
from ...presenters.users import get_user_display_name

_MEMBERSHIP_STATUS_LABELS = dict(SchoolStaffMembershipStatus.choices)


def _membership_status_label(value: str) -> str:
    """A status value's Polish label, or the raw value for one the enum no
    longer carries. A trail written under a status the product has since
    renamed or dropped must keep reading (QA-WEB-043) rather than 500 on
    ``SchoolStaffMembershipStatus(value)`` raising ``ValueError`` - the same
    "outlives the live vocabulary" fallback the web side applies to permission
    keys in ``lib/membershipHistory.ts``.
    """
    if not value:
        return ""
    return _MEMBERSHIP_STATUS_LABELS.get(value, value)


class SchoolStaffMembershipAuditEntrySerializer(serializers.ModelSerializer):
    """One row of the accountability trail a staff card promises (QA-WEB-043).

    ``fromStatus``/``toStatus`` and ``fromPermissions``/``toPermissions`` are
    mutually exclusive on the model (one pair per ``action``); both travel on
    every entry so the client does not need to branch on ``action`` to know
    which pair is populated, an empty status pair reads as "" on the wire, the
    same way ``from_status``/``to_status`` read blank before a membership's
    first status change.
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
            "reason",
            "createdAt",
        )

    def get_actorName(self, entry):
        return get_user_display_name(entry.actor) if entry.actor_id else ""

    def get_fromStatusLabel(self, entry):
        return _membership_status_label(entry.from_status)

    def get_toStatusLabel(self, entry):
        return _membership_status_label(entry.to_status)


class SchoolStaffMembershipAuditListSerializer(serializers.Serializer):
    items = SchoolStaffMembershipAuditEntrySerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
