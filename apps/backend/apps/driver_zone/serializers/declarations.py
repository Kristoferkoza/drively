from rest_framework import serializers

from apps.driver_zone.choices import LearnerDeclarationKind
from apps.driver_zone.models import LearnerDeclaration


class LearnerDeclarationSerializer(serializers.ModelSerializer):
    kindLabel = serializers.CharField(source="get_kind_display", read_only=True)
    happenedOn = serializers.DateField(source="happened_on")
    # The web form's limit, held here too because the column itself has none.
    note = serializers.CharField(
        max_length=500,
        allow_blank=True,
        required=False,
        error_messages={"max_length": "Notatka może mieć maksymalnie 500 znaków."},
    )

    class Meta:
        model = LearnerDeclaration
        fields = ("uuid", "kind", "kindLabel", "happenedOn", "note")
        read_only_fields = ("uuid", "kindLabel")

    def validate_kind(self, value: str) -> str:
        if value not in LearnerDeclarationKind.values:
            raise serializers.ValidationError(
                "Nieznany krok deklaracji.", code="unknown_declaration_step"
            )

        return value

    def create(self, validated_data):
        user = self.context["request"].user
        # A second declaration of the same step corrects the first: the learner
        # is telling us the date again, not that it happened twice.
        declaration, _ = LearnerDeclaration.objects.update_or_create(
            user=user,
            kind=validated_data["kind"],
            defaults={
                "happened_on": validated_data["happened_on"],
                "note": validated_data.get("note", ""),
            },
        )

        return declaration


class LearnerDeclarationListSerializer(serializers.Serializer):
    items = LearnerDeclarationSerializer(many=True, read_only=True)
