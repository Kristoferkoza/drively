"""Response shapes of the theory API.

Every one of these endpoints answers with a dictionary assembled in a service,
so the shape lived in that function and in a Zod schema on the other side of the
wire, and `/api/schema/` said "No response body" about all of them. These classes
are declaration only: they mirror what the services already return and are never
used to build a response, which is why they carry no `create`/`update`.

Written from the services, field by field, rather than guessed from names:
`exam_sessions.serialize_session_payload`, `serialize_answer`,
`serialize_question`, `calculate_result`, `serialize_exam_attempt_summary`,
`question_selection.serialize_question_from_model`, `build_options_snapshot`,
`build_media_snapshot`, `progress.get_theory_categories`, `get_theory_summary`.
"""

from rest_framework import serializers


class TheoryLicenseCategorySerializer(serializers.Serializer):
    code = serializers.CharField()
    name = serializers.CharField()
    order = serializers.IntegerField()


class TheoryQuestionOptionSerializer(serializers.Serializer):
    key = serializers.CharField()
    label = serializers.CharField()


class TheoryQuestionMediaSerializer(serializers.Serializer):
    type = serializers.CharField()
    url = serializers.CharField()
    mimeType = serializers.CharField(allow_blank=True)
    title = serializers.CharField(allow_blank=True)
    alt = serializers.CharField(allow_blank=True)


class TheoryPracticeQuestionSerializer(serializers.Serializer):
    """A question as practice and quick review see it, before it is answered."""

    id = serializers.IntegerField()
    sourceQuestionId = serializers.CharField()
    scope = serializers.CharField()
    points = serializers.IntegerField()
    category = serializers.CharField()
    topic = serializers.CharField(allow_blank=True)
    text = serializers.CharField()
    options = TheoryQuestionOptionSerializer(many=True)
    media = TheoryQuestionMediaSerializer(allow_null=True)
    # Only the mistakes list carries it: it is what makes the list an order.
    lastAnsweredAt = serializers.DateTimeField(required=False)


class TheoryCategorySerializer(serializers.Serializer):
    id = serializers.CharField()
    slug = serializers.CharField()
    category = serializers.CharField()
    order = serializers.IntegerField()
    name = serializers.CharField()
    description = serializers.CharField(allow_blank=True)
    completedQuestions = serializers.IntegerField()
    totalQuestions = serializers.IntegerField()


class TheorySummarySerializer(serializers.Serializer):
    totalQuestions = serializers.IntegerField()
    answeredQuestions = serializers.IntegerField()
    accuracy = serializers.FloatField()
    mistakesCount = serializers.IntegerField()
    examAttemptsCount = serializers.IntegerField()
    bestExamScore = serializers.IntegerField(allow_null=True)
    lastExamScore = serializers.IntegerField(allow_null=True)


class TheoryPracticeAnswerResultSerializer(serializers.Serializer):
    """What comes back after answering one practice question.

    `resolved` repeats `isCorrect` on purpose: the mistakes list uses it to
    decide whether the question leaves the list, and the two could drift apart
    later without the client having to change.
    """

    sourceQuestionId = serializers.CharField()
    selectedAnswer = serializers.CharField()
    isCorrect = serializers.BooleanField()
    correctAnswer = serializers.CharField()
    explanation = serializers.CharField(allow_null=True)
    answeredAt = serializers.DateTimeField()
    resolved = serializers.BooleanField()


class ExamSessionQuestionSerializer(serializers.Serializer):
    """The snapshot taken when the session started, not the live question.

    An exam has to stay the exam it was: editing a question afterwards must not
    change what someone was asked, which is why these fields come from the
    snapshot columns.
    """

    id = serializers.CharField()
    sourceQuestionId = serializers.CharField()
    scope = serializers.CharField()
    points = serializers.IntegerField()
    text = serializers.CharField()
    options = TheoryQuestionOptionSerializer(many=True)
    media = TheoryQuestionMediaSerializer(allow_null=True)
    correctAnswer = serializers.CharField(required=False)
    startedAt = serializers.DateTimeField(required=False, allow_null=True)
    deadlineAt = serializers.DateTimeField(required=False, allow_null=True)


class ExamSessionAnswerSerializer(serializers.Serializer):
    questionId = serializers.CharField()
    selectedAnswer = serializers.CharField(allow_null=True)
    timedOut = serializers.BooleanField()
    # Both appear only once the session is finished: telling someone mid-exam
    # whether they were right would be a different product.
    isCorrect = serializers.BooleanField(required=False)
    awardedPoints = serializers.IntegerField(required=False)


class ExamResultSerializer(serializers.Serializer):
    score = serializers.IntegerField()
    maxScore = serializers.IntegerField()
    passScore = serializers.IntegerField()
    passed = serializers.BooleanField()
    correctAnswers = serializers.IntegerField()
    totalAnswers = serializers.IntegerField()


class ExamSessionSerializer(serializers.Serializer):
    sessionId = serializers.CharField()
    licenseCategory = serializers.CharField()
    status = serializers.CharField()
    currentIndex = serializers.IntegerField()
    totalQuestions = serializers.IntegerField()
    startedAt = serializers.DateTimeField()
    serverNow = serializers.DateTimeField()
    globalDeadlineAt = serializers.DateTimeField()
    currentQuestion = ExamSessionQuestionSerializer(allow_null=True)
    answers = ExamSessionAnswerSerializer(many=True)
    reviewQuestions = ExamSessionQuestionSerializer(many=True, allow_null=True)
    result = ExamResultSerializer(allow_null=True)


class ExamAttemptSummarySerializer(serializers.Serializer):
    sessionId = serializers.CharField()
    licenseCategory = serializers.CharField()
    status = serializers.CharField()
    startedAt = serializers.DateTimeField()
    finishedAt = serializers.DateTimeField(allow_null=True)
    durationSeconds = serializers.IntegerField(allow_null=True)
    score = serializers.IntegerField()
    maxScore = serializers.IntegerField()
    passScore = serializers.IntegerField()
    passed = serializers.BooleanField()
    correctAnswers = serializers.IntegerField()
    totalAnswers = serializers.IntegerField()


class GuestExamClaimResultSerializer(serializers.Serializer):
    """How many guest sessions were attached to the account that just signed in."""

    claimedCount = serializers.IntegerField()


class OfflineExamUploadResultSerializer(ExamAttemptSummarySerializer):
    """The attempt as history now holds it, after the server scored it itself.

    `skippedQuestions` is how many answers named a question the catalog no longer
    has. It is normally zero, and when it is not, the phone owes the learner an
    explanation for a score lower than the one it showed them offline.
    """

    skippedQuestions = serializers.IntegerField()


class TheoryCatalogReleaseSerializer(serializers.Serializer):
    version = serializers.CharField()
    publishedAt = serializers.DateTimeField(allow_null=True)
    sourceFileName = serializers.CharField(required=False)


class TheoryCatalogLayerSerializer(serializers.Serializer):
    questionCount = serializers.IntegerField()
    bytes = serializers.IntegerField()


class TheoryCatalogLayersSerializer(serializers.Serializer):
    text = TheoryCatalogLayerSerializer()
    images = TheoryCatalogLayerSerializer()
    videos = TheoryCatalogLayerSerializer()


class TheoryCatalogManifestQuestionSerializer(serializers.Serializer):
    id = serializers.CharField()
    contentHash = serializers.CharField()
    mediaUrl = serializers.CharField(allow_blank=True)
    mediaType = serializers.CharField(allow_blank=True)
    mediaBytes = serializers.IntegerField()


class TheoryExamBlueprintEntrySerializer(serializers.Serializer):
    scope = serializers.CharField()
    points = serializers.IntegerField()
    count = serializers.IntegerField()


class TheoryExamRulesSerializer(serializers.Serializer):
    """The exam rules as data, so the phone follows them without restating them.

    Offline the draw happens on the device, and copying the blueprint into the
    app would be the same domain rule written twice in two languages.
    """

    blueprint = TheoryExamBlueprintEntrySerializer(many=True)
    totalSeconds = serializers.IntegerField()
    basicReadSeconds = serializers.IntegerField()
    basicAnswerSeconds = serializers.IntegerField()
    specialistTotalSeconds = serializers.IntegerField()
    passScore = serializers.IntegerField()


class TheoryCatalogAttributionSerializer(serializers.Serializer):
    attribution = serializers.CharField()


class TheoryCatalogManifestSerializer(serializers.Serializer):
    release = TheoryCatalogReleaseSerializer()
    licenseCategory = serializers.CharField()
    layers = TheoryCatalogLayersSerializer()
    questions = TheoryCatalogManifestQuestionSerializer(many=True)
    exam = TheoryExamRulesSerializer()
    accessExpiresAt = serializers.DateTimeField(allow_null=True)


class TheoryCatalogBundleQuestionSerializer(serializers.Serializer):
    id = serializers.CharField()
    contentHash = serializers.CharField()
    scope = serializers.CharField()
    points = serializers.IntegerField()
    category = serializers.CharField()
    text = serializers.CharField()
    correctAnswer = serializers.CharField()
    explanation = serializers.CharField(allow_blank=True)
    mediaType = serializers.CharField(allow_blank=True)
    mediaUrl = serializers.CharField(allow_blank=True)
    mediaBytes = serializers.IntegerField()
    options = TheoryQuestionOptionSerializer(many=True)


class TheoryCatalogBundleSerializer(serializers.Serializer):
    release = TheoryCatalogReleaseSerializer()
    licenseCategory = serializers.CharField()
    questions = TheoryCatalogBundleQuestionSerializer(many=True)
