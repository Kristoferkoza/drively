from rest_framework import serializers

from .constants import DEFAULT_LICENSE_CATEGORY_CODE, LICENSE_CATEGORY_CODES
from .models import AnswerKey, Question
from .services.question_selection import localized_option_label, localized_question_text


class QuestionListSerializer(serializers.ModelSerializer):
    options = serializers.SerializerMethodField()
    media = serializers.SerializerMethodField()
    sourceQuestionId = serializers.CharField(source="external_id")
    text = serializers.SerializerMethodField()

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

    @property
    def _language(self):
        return self.context.get("language")

    def get_text(self, obj):
        return localized_question_text(obj, self._language)

    def get_options(self, obj):
        return [
            {"key": option.key, "label": localized_option_label(option, self._language)}
            for option in obj.options.all()
        ]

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
    language = serializers.CharField(required=False, allow_blank=True, default="")


class SubmitMistakeAnswerSerializer(serializers.Serializer):
    selectedAnswer = serializers.ChoiceField(choices=AnswerKey.choices)
    licenseCategory = serializers.ChoiceField(
        choices=[(code, code) for code in LICENSE_CATEGORY_CODES],
        default=DEFAULT_LICENSE_CATEGORY_CODE,
        required=False,
    )
