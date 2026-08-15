"""Branch (oddział) serializers for the settings panel (UST-02)."""

from rest_framework import serializers

from ..models import Branch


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

    def get_staffCount(self, branch):
        """How many memberships are pinned to this branch.

        School-wide memberships (``all_branches``) are deliberately not counted:
        they reach every branch, so counting them here would make each branch
        look staffed by people who were never assigned to it.
        """
        return branch.staff_memberships.filter(all_branches=False).count()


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


class SchoolMembershipBranchesWriteSerializer(serializers.Serializer):
    """Which branches a membership reaches (UST-02).

    ``allBranches`` is the explicit school-wide marker, never an empty list: an
    empty ``branchUuids`` with ``allBranches=False`` means *no* branch, which is
    the fail-closed reading the model documents. Sending both is allowed and the
    marker wins, because that is how it behaves at read time too.
    """

    allBranches = serializers.BooleanField()
    branchUuids = serializers.ListField(
        child=serializers.UUIDField(),
        required=False,
        default=list,
    )
