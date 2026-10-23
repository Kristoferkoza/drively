"""Branch (oddział) serializers for the settings panel."""

from rest_framework import serializers

from apps.common.postal_code import postal_code_validator

from ..models import Branch


class SchoolBranchSerializer(serializers.ModelSerializer):
    postalCode = serializers.CharField(source="postal_code")
    isDefault = serializers.BooleanField(source="is_default")
    isActive = serializers.BooleanField(source="is_active")
    # Annotated by `get_school_branches`, so a branch is serialized only as that selector reads it.
    staffCount = serializers.IntegerField(source="staff_count", read_only=True)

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


class SchoolBranchWriteSerializer(serializers.ModelSerializer):
    postalCode = serializers.CharField(
        source="postal_code",
        required=False,
        allow_blank=True,
        max_length=16,
        validators=[postal_code_validator],
    )

    class Meta:
        model = Branch
        fields = ("name", "street", "postalCode", "city")
        extra_kwargs = {
            "name": {"required": True},
            "street": {"required": False, "allow_blank": True},
            "city": {"required": False, "allow_blank": True},
        }

    def validate_name(self, name):
        # Every branch picker lists active branches by name alone, so two equal names cannot be told apart.
        # Compared in Python: SQLite folds only ASCII case, and a school has a handful of branches.
        others = Branch.objects.filter(school=self.context["school"], is_active=True)
        if self.instance is not None:
            others = others.exclude(pk=self.instance.pk)
        if name.casefold() in {other.casefold() for other in others.values_list("name", flat=True)}:
            raise serializers.ValidationError(
                "Szkoła ma już oddział o tej nazwie.", code="branch_name_taken"
            )
        return name
