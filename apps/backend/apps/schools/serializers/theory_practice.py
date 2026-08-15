from rest_framework import serializers


class TheoryPracticeAttemptSerializer(serializers.Serializer):
    finishedAt = serializers.DateTimeField(allow_null=True)
    score = serializers.IntegerField()
    maxScore = serializers.IntegerField()
    passScore = serializers.IntegerField()
    passed = serializers.BooleanField()
    category = serializers.CharField()


class TheoryPracticeSignalSerializer(serializers.Serializer):
    attempts = TheoryPracticeAttemptSerializer(many=True)
    attemptCount = serializers.IntegerField()
    passedCount = serializers.IntegerField()
    bestScore = serializers.IntegerField()
    lastAttemptAt = serializers.DateTimeField(allow_null=True)
    # Always false: practice in the question bank is not statutory readiness.
    isFormalReadiness = serializers.BooleanField()
