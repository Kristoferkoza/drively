"""What paperwork is missing, and whose."""

from rest_framework import serializers


class MissingEntryLessonSerializer(serializers.Serializer):
    lessonUuid = serializers.CharField()
    date = serializers.DateField()
    instructor = serializers.CharField()


class ReadyForExportSerializer(serializers.Serializer):
    enrollmentUuid = serializers.CharField()
    student = serializers.CharField()
    lessonCount = serializers.IntegerField()


class AmendmentCountsSerializer(serializers.Serializer):
    total = serializers.IntegerField()
    pending = serializers.IntegerField()
    approved = serializers.IntegerField()
    rejected = serializers.IntegerField()


class InstructorGapSerializer(serializers.Serializer):
    membershipUuid = serializers.CharField(allow_blank=True)
    name = serializers.CharField()
    lessonsWithoutEntry = serializers.IntegerField()
    entriesWithoutSignature = serializers.IntegerField()


class DocumentationUnmeasurableSerializer(serializers.Serializer):
    metric = serializers.CharField()
    label = serializers.CharField()  # type: ignore[assignment]
    reason = serializers.CharField()


class DocumentationReportSerializer(serializers.Serializer):
    windowDays = serializers.IntegerField()
    windowFrom = serializers.DateField()
    windowTo = serializers.DateField()
    lessonsWithoutEntryCount = serializers.IntegerField()
    # The count is the whole truth; the list is capped so one very bad month
    # cannot turn a report into a data dump.
    lessonsWithoutEntry = MissingEntryLessonSerializer(many=True)
    entriesWithoutSignatureCount = serializers.IntegerField()
    # Which signature is missing decides who to chase: the instructor is on
    # staff, the student has to be asked to come back.
    entriesWithoutInstructorSignature = serializers.IntegerField()
    entriesWithoutStudentSignature = serializers.IntegerField()
    coursesReadyForExport = ReadyForExportSerializer(many=True)
    amendments = AmendmentCountsSerializer()
    certificatesIssued = serializers.IntegerField()
    certificatesRefused = serializers.IntegerField()
    # The spec asks for this and forbids publishing it in the same sentence. It
    # travels only through the school-scoped panel endpoint and counts what is
    # missing rather than scoring anybody.
    instructorGaps = InstructorGapSerializer(many=True)
    unmeasurable = DocumentationUnmeasurableSerializer(many=True)
