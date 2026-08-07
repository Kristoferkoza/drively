from rest_framework import serializers

from .constants import DEFAULT_LICENSE_CATEGORY_CODE, LICENSE_CATEGORY_CODES
from .models import AnswerKey, Question
from .services.question_selection import (
    build_media_snapshot,
    localized_option_label,
    localized_question_text,
)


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
        # The exam session builds the same payload from the same fields. One
        # copy, so a fix to the media contract cannot land in only one of the
        # two places a question is served from.
        return build_media_snapshot(obj)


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
