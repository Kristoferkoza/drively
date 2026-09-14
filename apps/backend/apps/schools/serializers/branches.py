"""Branch (oddział) serializers for the settings panel."""

from rest_framework import serializers

from ..models import Branch
from ..models.choices import SchoolStaffDataScope


class SchoolBranchSerializer(serializers.ModelSerializer):
    postalCode = serializers.CharField(source="postal_code")
    isDefault = serializers.BooleanField(source="is_default")
    isActive = serializers.BooleanField(source="is_active")
    staffCount = serializers.SerializerMethodField()

    class Meta:
        model = Branch
        fields = (
            "uuid",
            "name",
            "street",
            "postalCode",
            "city",
            "isDefault",
            "isActive",
            "staffCount",
        )

    def get_staffCount(self, branch) -> int:
        """How many memberships are pinned to this branch.

        School-wide memberships reach every branch, so counting them would make each one look staffed by people never posted to it.
        """
        return branch.staff_memberships.filter(data_scope=SchoolStaffDataScope.BRANCHES).count()


class SchoolBranchWriteSerializer(serializers.ModelSerializer):
    postalCode = serializers.CharField(
        source="postal_code",
        required=False,
        allow_blank=True,
        max_length=16,
    )

    class Meta:
        model = Branch
        fields = ("name", "street", "postalCode", "city")
        extra_kwargs = {
            "name": {"required": True},
            "street": {"required": False, "allow_blank": True},
            "city": {"required": False, "allow_blank": True},
        }
