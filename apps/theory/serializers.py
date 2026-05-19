from rest_framework import serializers

from .models import AnswerKey, Question


class QuestionListSerializer(serializers.ModelSerializer):
    options = serializers.SerializerMethodField()
    sourceQuestionId = serializers.CharField(source="external_id")

    class Meta:
        model = Question
        fields = (
            "id",
            "sourceQuestionId",
            "scope",
            "points",
            "category",
            "topic",
            "text",
            "options",
            "is_active",
        )

    def get_options(self, obj):
        return [{"key": option.key, "label": option.label} for option in obj.options.all()]


class SubmitAnswerSerializer(serializers.Serializer):
    questionId = serializers.UUIDField()
    selectedAnswer = serializers.ChoiceField(
        choices=AnswerKey.choices,
        allow_null=True,
        required=False,
    )


class SubmitMistakeAnswerSerializer(serializers.Serializer):
    selectedAnswer = serializers.ChoiceField(choices=AnswerKey.choices)
