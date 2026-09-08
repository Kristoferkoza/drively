"""The two scheduling answers that were only ever dictionaries (L26-KON-02).

Lesson options and the availability change preview are assembled in services and
returned as-is, so their shape lived in those functions and in a Zod schema on the
other side. Written field by field from `services/lesson_options.py` and
`services/availability.py`; declaration only, never used to build a response.
"""

from rest_framework import serializers


class LessonStudentOptionSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    name = serializers.CharField()
    email = serializers.EmailField()
    category = serializers.CharField()
    # QA-40: the course start date, which is how the scheduling dialog tells
    # apart one learner enrolled several times in the same category. Same field
    # and same reasoning as the exam dialog's own option (QA-11).
    startedAt = serializers.DateField()
    # L26-FIN-02: 0 means no overdue instalment, amounts are always positive.
    overdueInstallmentAmount = serializers.IntegerField()


class LessonInstructorOptionSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    name = serializers.CharField()
    email = serializers.EmailField()
    categories = serializers.ListField(child=serializers.CharField())


class LessonBalanceOptionSerializer(serializers.Serializer):
    """A pot of paid hours the office can book against."""

    uuid = serializers.UUIDField()
    studentName = serializers.CharField()
    studentEmail = serializers.EmailField()
    serviceName = serializers.CharField()
    category = serializers.CharField(allow_null=True)
    purchasedUnits = serializers.FloatField()
    usedUnits = serializers.FloatField()
    scheduledUnits = serializers.FloatField()
    availableUnits = serializers.FloatField()
    unitLabel = serializers.CharField()


class LessonVehicleOptionSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    name = serializers.CharField()
    category = serializers.CharField()
    # QA-WEB-070: the office picks a vehicle from this list, so an expired
    # inspection or OC insurance has to be visible here, not only on the
    # separate Serwis tab.
    inspectionValidUntil = serializers.DateField(allow_null=True)
    inspectionExpired = serializers.BooleanField()
    insuranceValidUntil = serializers.DateField(allow_null=True)
    insuranceExpired = serializers.BooleanField()


class SchoolLessonOptionsSerializer(serializers.Serializer):
    """Everything the lesson form needs to offer, already filtered by category."""

    students = LessonStudentOptionSerializer(many=True)
    instructors = LessonInstructorOptionSerializer(many=True)
    drivingHourBalances = LessonBalanceOptionSerializer(many=True)
    vehicles = LessonVehicleOptionSerializer(many=True)


class AvailabilityTimeRangeSerializer(serializers.Serializer):
    # Wall-clock strings, not datetimes: availability is a weekly pattern, and a
    # date on it would be a different fact.
    start = serializers.CharField()
    end = serializers.CharField()


class ConflictingLessonPreviewSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    date = serializers.DateField()
    # `from` is a Python keyword, so the field is declared by name rather than
    # by attribute.
    to = serializers.CharField()
    studentName = serializers.CharField()
    summary = serializers.CharField()


class AvailabilityOverlapPreviewSerializer(serializers.Serializer):
    date = serializers.DateField()
    requestedRange = AvailabilityTimeRangeSerializer()
    overlappingWeeklyRanges = AvailabilityTimeRangeSerializer(many=True)
    suggestedRanges = AvailabilityTimeRangeSerializer(many=True)
    isFullyCovered = serializers.BooleanField()


class AvailabilityChangePreviewSerializer(serializers.Serializer):
    """What a proposed availability change would collide with, before saving it.

    The whole point of the endpoint is that the office sees the damage first, so
    the count and the flag are part of the answer rather than something the
    client derives and could derive differently.
    """

    conflictingLessons = ConflictingLessonPreviewSerializer(many=True)
    conflictingLessonsCount = serializers.IntegerField()
    hasLessonConflicts = serializers.BooleanField()
    extraAvailabilityOverlaps = AvailabilityOverlapPreviewSerializer(many=True)


ConflictingLessonPreviewSerializer._declared_fields["from"] = serializers.CharField()
