from uuid import UUID

from rest_framework import serializers

from ..exam_rules import exam_result_can_be_recorded
from ..models import (
    CourseExam,
    SchoolStaffDataScope,
)
from ..presenters.users import get_user_display_name
from ..services.readiness import get_exam_display_label


class CourseExamStudentOptionSerializer(serializers.Serializer):
    """One learner the exam dialog may name, with what its label needs and nothing else."""

    uuid = serializers.UUIDField()
    fullName = serializers.SerializerMethodField()
    category = serializers.CharField()
    startedAt = serializers.DateField(source="started_at")

    def get_fullName(self, enrollment) -> str:
        return get_user_display_name(enrollment.user)


class CourseExamExaminerOptionSerializer(serializers.Serializer):
    uuid = serializers.UUIDField(source="user.uuid")
    name = serializers.SerializerMethodField()

    def get_name(self, membership) -> str:
        return get_user_display_name(membership.user)


class CourseExamSerializer(serializers.ModelSerializer):
    examKind = serializers.CharField(source="kind")
    examType = serializers.CharField(source="type")
    scheduledAt = serializers.DateTimeField(source="scheduled_at", allow_null=True)
    theoryPoints = serializers.IntegerField(source="theory_points", allow_null=True)
    practicePassed = serializers.BooleanField(source="practice_passed", allow_null=True)
    resultNote = serializers.CharField(source="result_note", allow_blank=True)
    enrollmentUuid = serializers.UUIDField(source="enrollment.uuid")
    studentName = serializers.SerializerMethodField()
    studentEmail = serializers.EmailField(source="enrollment.user.email")
    category = serializers.CharField(source="enrollment.category")
    courseLabel = serializers.CharField(source="enrollment.course_label", allow_blank=True)
    # the exam dialog tells apart one student's enrolments by the course
    # start date, and the exam's own row must carry it even when that enrolment
    # has left the active roster the dialog lists.
    startedAt = serializers.DateField(source="enrollment.started_at")
    label = serializers.SerializerMethodField()  # type: ignore[assignment]
    examinerUuid = serializers.SerializerMethodField()
    # The picker only offers staff eligible today, so the recorded examiner's
    # name travels with the exam: deactivated, they would otherwise vanish from
    # the dialog with no way to tell who ran it.
    examinerName = serializers.SerializerMethodField()
    courseScope = serializers.CharField(source="course_scope", allow_blank=True)
    # The same rule as the refusal of a result before the term, so a client asks instead of dating.
    canRecordResult = serializers.SerializerMethodField()

    class Meta:
        model = CourseExam
        fields = (
            "uuid",
            "enrollmentUuid",
            "studentName",
            "studentEmail",
            "category",
            "courseLabel",
            "startedAt",
            "examKind",
            "examType",
            "label",
            "status",
            "scheduledAt",
            "theoryPoints",
            "practicePassed",
            "resultNote",
            "examinerUuid",
            "examinerName",
            "courseScope",
            "canRecordResult",
            "createdAt",
            "updatedAt",
        )

    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")

    def get_studentName(self, exam) -> str:
        return get_user_display_name(exam.enrollment.user)

    def get_label(self, exam) -> str:
        return get_exam_display_label(exam)

    def get_examinerUuid(self, exam) -> UUID | None:
        return exam.examiner.user.uuid if exam.examiner_id else None

    def get_canRecordResult(self, exam) -> bool:
        return exam_result_can_be_recorded(exam.scheduled_at)

    def get_examinerName(self, exam) -> str:
        return get_user_display_name(exam.examiner.user) if exam.examiner_id else ""


class CourseExamListResponseSerializer(serializers.Serializer):
    items = CourseExamSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    scheduledCount = serializers.IntegerField(min_value=0)
    passedCount = serializers.IntegerField(min_value=0)
    failedCount = serializers.IntegerField(min_value=0)
    # Scheduled with the date behind it, so the result is still to be entered.
    toSettleCount = serializers.IntegerField(min_value=0)


class PracticalExamAttemptSummarySerializer(serializers.Serializer):
    # Null under the minimum sample: a percentage of a handful of attempts describes people.
    passRate = serializers.IntegerField(min_value=0, max_value=100, allow_null=True)
    totalAttempts = serializers.IntegerField(min_value=0)
    countedAttempts = serializers.IntegerField(min_value=0)
    passedAttempts = serializers.IntegerField(min_value=0)
    failedAttempts = serializers.IntegerField(min_value=0)
    scheduledAttempts = serializers.IntegerField(min_value=0)
    cancelledAttempts = serializers.IntegerField(min_value=0)
    scope = serializers.ChoiceField(choices=SchoolStaffDataScope.choices)


class PassRateInstructorRowSerializer(serializers.Serializer):
    uuid = serializers.UUIDField()
    name = serializers.CharField()
    totalCount = serializers.IntegerField(min_value=0)
    passedCount = serializers.IntegerField(min_value=0)
    passRate = serializers.IntegerField(min_value=0, max_value=100, allow_null=True)


class PassRateCategoryRowSerializer(serializers.Serializer):
    category = serializers.CharField()
    totalCount = serializers.IntegerField(min_value=0)
    passedCount = serializers.IntegerField(min_value=0)
    passRate = serializers.IntegerField(min_value=0, max_value=100, allow_null=True)


class PassRateBreakdownSerializer(serializers.Serializer):
    scope = serializers.ChoiceField(choices=SchoolStaffDataScope.choices)
    instructors = PassRateInstructorRowSerializer(many=True)
    categories = PassRateCategoryRowSerializer(many=True)


class PracticalExamAttemptListResponseSerializer(serializers.Serializer):
    items = CourseExamSerializer(many=True)
    totalCount = serializers.IntegerField(min_value=0)
    summary = PracticalExamAttemptSummarySerializer()
    # the same population as the summary, split by who taught and by
    # category, so a school can compare itself with the starosta's published
    # analysis (art. 43 ust. 1 pkt 6) instead of guessing.
    breakdown = PassRateBreakdownSerializer()
    # The whole page, list included, covers attempts dated in this many last days.
    windowDays = serializers.IntegerField(min_value=1)
