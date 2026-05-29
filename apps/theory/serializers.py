from rest_framework import serializers

from .constants import DEFAULT_LICENSE_CATEGORY_CODE, LICENSE_CATEGORY_CODES
from .models import AnswerKey, Question


class QuestionListSerializer(serializers.ModelSerializer):
    options = serializers.SerializerMethodField()
    media = serializers.SerializerMethodField()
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
            "media",
            "is_active",
        )

    def get_options(self, obj):
        return [{"key": option.key, "label": option.label} for option in obj.options.all()]

    def get_media(self, obj):
        if not obj.media_url:
            return None

        return {
            "type": obj.media_type,
            "url": obj.media_url,
            "mimeType": obj.media_mime_type,
            "title": obj.media_title,
            "alt": obj.media_alt,
        }


class LicenseCategorySerializer(serializers.Serializer):
    code = serializers.CharField()
    name = serializers.CharField()
    order = serializers.IntegerField()


class SubmitAnswerSerializer(serializers.Serializer):
    questionId = serializers.UUIDField()
    selectedAnswer = serializers.ChoiceField(
        choices=AnswerKey.choices,
        allow_null=True,
        required=False,
    )


class CreateExamSessionSerializer(serializers.Serializer):
    licenseCategory = serializers.ChoiceField(
        choices=[(code, code) for code in LICENSE_CATEGORY_CODES],
        default=DEFAULT_LICENSE_CATEGORY_CODE,
    )


class SubmitMistakeAnswerSerializer(serializers.Serializer):
    selectedAnswer = serializers.ChoiceField(choices=AnswerKey.choices)
    licenseCategory = serializers.ChoiceField(
        choices=[(code, code) for code in LICENSE_CATEGORY_CODES],
        default=DEFAULT_LICENSE_CATEGORY_CODE,
        required=False,
    )
