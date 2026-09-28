from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from .constants import (
    DEFAULT_LICENSE_CATEGORY_CODE,
    LICENSE_CATEGORY_CODES,
    MAX_OFFLINE_EXAM_ANSWERS,
)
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

    def get_text(self, obj) -> str:
        return localized_question_text(obj, self._language)

    @extend_schema_field(serializers.ListField(child=serializers.DictField()))
    def get_options(self, obj):
        return [
            {"key": option.key, "label": localized_option_label(option, self._language)}
            for option in obj.options.all()
        ]

    @extend_schema_field(serializers.DictField(allow_null=True))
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
    accelerated = serializers.BooleanField(required=False, default=False)


class SubmitMistakeAnswerSerializer(serializers.Serializer):
    selectedAnswer = serializers.ChoiceField(choices=AnswerKey.choices)
    licenseCategory = serializers.ChoiceField(
        choices=[(code, code) for code in LICENSE_CATEGORY_CODES],
        default=DEFAULT_LICENSE_CATEGORY_CODE,
        required=False,
    )
    # The next two are sent only when replaying an answer given with no network:
    # the identifier so the replay can be repeated without counting twice, the
    # timestamp so it keeps its place among the user's answers.
    clientAnswerId = serializers.CharField(
        max_length=64, required=False, allow_blank=True, default=""
    )
    answeredAt = serializers.DateTimeField(required=False, allow_null=True, default=None)


class OfflineExamAnswerSerializer(serializers.Serializer):
    sourceQuestionId = serializers.CharField(max_length=160)
    selectedAnswer = serializers.ChoiceField(
        choices=AnswerKey.choices, allow_null=True, required=False, default=None
    )
    timedOut = serializers.BooleanField(required=False, default=False)
    answeredAt = serializers.DateTimeField()


class UploadOfflineExamSessionSerializer(serializers.Serializer):
    """One exam solved on a device with no network, sent when the network returns.

    The answers are the whole record, in the order the exam asked them, and no score travels with them.
    """

    # An identifier the phone generated. It only ever has to be unique for one
    # user, so nothing about it needs to be unguessable.
    clientSessionId = serializers.CharField(max_length=64)
    licenseCategory = serializers.ChoiceField(
        choices=[(code, code) for code in LICENSE_CATEGORY_CODES],
        default=DEFAULT_LICENSE_CATEGORY_CODE,
        required=False,
    )
    startedAt = serializers.DateTimeField()
    finishedAt = serializers.DateTimeField()
    accelerated = serializers.BooleanField(required=False, default=False)
    answers = OfflineExamAnswerSerializer(many=True, allow_empty=False)

    def validate_answers(self, value):
        # The blueprint decides the real length (32 today). This cap is only so
        # an upload cannot ask the server to write an unbounded number of rows.
        if len(value) > MAX_OFFLINE_EXAM_ANSWERS:
            raise serializers.ValidationError(
                f"Egzamin nie może zawierać więcej niż {MAX_OFFLINE_EXAM_ANSWERS} odpowiedzi.",
                code="too_many_answers",
            )
        return value


class TheoryQuerySerializer(serializers.Serializer):
    """The two switches every theory read accepts."""

    licenseCategory = serializers.CharField(required=False, allow_blank=True)
    language = serializers.CharField(required=False, allow_blank=True)
