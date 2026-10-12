"""Response shapes of the theory API, declaration only.

Every endpoint here answers with a dictionary assembled in a service, so these classes mirror what those services already return and are never used to build a response, which is why they carry no `create`/`update`.
"""

from rest_framework import serializers


class TheoryLicenseCategorySerializer(serializers.Serializer):
    code = serializers.CharField()
    name = serializers.CharField()
    order = serializers.IntegerField()


class TheoryQuestionOptionSerializer(serializers.Serializer):
    key = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]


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


class InProgressExamSerializer(serializers.Serializer):
    sessionId = serializers.UUIDField()
    # 0-based, as in the session payload.
    currentIndex = serializers.IntegerField(min_value=0)
    totalQuestions = serializers.IntegerField(min_value=1)
    # A snapshot of the server's clock at read time; clients only format it.
    remainingSeconds = serializers.IntegerField(min_value=0)


class TheorySummarySerializer(serializers.Serializer):
    totalQuestions = serializers.IntegerField()
    answeredQuestions = serializers.IntegerField()
    accuracy = serializers.FloatField()
    mistakesCount = serializers.IntegerField()
    examAttemptsCount = serializers.IntegerField()
    bestExamScore = serializers.IntegerField(allow_null=True)
    lastExamScore = serializers.IntegerField(allow_null=True)
    inProgressExam = InProgressExamSerializer(allow_null=True)


class TheoryPracticeAnswerResultSerializer(serializers.Serializer):
    """What comes back after answering one practice question.

    `resolved` repeats `isCorrect` so the mistakes list can decide whether a question leaves it, and the two may drift apart later.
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

    An exam has to stay the exam it was, so editing a question afterwards cannot change what somebody was asked.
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
    accelerated = serializers.BooleanField()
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
    accelerated = serializers.BooleanField()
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

    `skippedQuestions` counts answers naming a question the catalog no longer has, which is what the phone owes the learner an explanation for.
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

    The draw happens on the device offline, and a copy in the app would be the same rule written twice in two languages.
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
