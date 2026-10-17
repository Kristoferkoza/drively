from datetime import datetime

from django.utils import timezone
from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from ..models import CourseEnrollment, InstructorAssignmentProposal, OperationsInboxEventType
from ..presenters.users import get_user_display_name
from ..selectors.operations_inbox_items import handling_due_at
from .lessons import DrivingLessonSerializer
from .student_instructors import SchoolStudentWaitingInstructorItemSerializer


class InstructorDashboardStudentSerializer(serializers.ModelSerializer):
    studentUuid = serializers.UUIDField(source="user.uuid")
    fullName = serializers.SerializerMethodField()
    email = serializers.EmailField(source="user.email")
    phoneNumber = serializers.CharField(source="user.phone", allow_blank=True)
    courseLabel = serializers.CharField(source="course_label", allow_blank=True)
    startedAt = serializers.DateField(source="started_at")
    nextLessonAt = serializers.DateTimeField(source="next_lesson_at", allow_null=True)
    practice = serializers.SerializerMethodField()

    class Meta:
        model = CourseEnrollment
        fields = (
            "uuid",
            "studentUuid",
            "fullName",
            "email",
            "phoneNumber",
            "category",
            "courseLabel",
            "startedAt",
            "nextLessonAt",
            "practice",
        )

    def get_fullName(self, enrollment) -> str:
        return get_user_display_name(enrollment.user)

    @extend_schema_field(serializers.DictField())
    def get_practice(self, enrollment):
        return {
            "done": enrollment.practice_done,
            "required": enrollment.practice_required,
        }


class FirstLessonPlanningStudentSerializer(serializers.ModelSerializer):
    studentUuid = serializers.UUIDField(source="user.uuid")
    fullName = serializers.SerializerMethodField()
    phoneNumber = serializers.CharField(source="user.phone", allow_blank=True)
    courseLabel = serializers.CharField(source="course_label", allow_blank=True)
    assignedInstructorUuid = serializers.UUIDField(source="assigned_instructor.user.uuid")
    assignedInstructorName = serializers.SerializerMethodField()
    assignedInstructorAt = serializers.DateTimeField(
        source="assigned_instructor_at",
        allow_null=True,
    )
    daysSinceInstructorAssigned = serializers.SerializerMethodField()
    dueAt = serializers.SerializerMethodField()
    startedAt = serializers.DateField(source="started_at")

    class Meta:
        model = CourseEnrollment
        fields = (
            "uuid",
            "studentUuid",
            "fullName",
            "phoneNumber",
            "category",
            "courseLabel",
            "startedAt",
            "assignedInstructorUuid",
            "assignedInstructorName",
            "assignedInstructorAt",
            "daysSinceInstructorAssigned",
            "dueAt",
        )

    def get_fullName(self, enrollment) -> str:
        return get_user_display_name(enrollment.user)

    def get_assignedInstructorName(self, enrollment) -> str:
        return get_user_display_name(enrollment.assigned_instructor.user)

    def get_daysSinceInstructorAssigned(self, enrollment) -> int:
        if not enrollment.assigned_instructor_at:
            return 0

        assigned_at = timezone.localtime(enrollment.assigned_instructor_at).date()
        return max((timezone.localdate() - assigned_at).days, 0)

    # The inbox's deadline for the same case, so the card and the inbox agree on late.
    def get_dueAt(self, enrollment) -> datetime | None:
        return handling_due_at(
            OperationsInboxEventType.STUDENT_WITHOUT_FIRST_LESSON, enrollment.assigned_instructor_at
        )


class PendingInstructorProposalDashboardSerializer(serializers.ModelSerializer):
    enrollmentUuid = serializers.UUIDField(source="enrollment.uuid")
    studentUuid = serializers.UUIDField(source="enrollment.user.uuid")
    studentName = serializers.SerializerMethodField()
    studentPhone = serializers.CharField(source="enrollment.user.phone", allow_blank=True)
    category = serializers.CharField(source="enrollment.category")
    courseLabel = serializers.CharField(source="enrollment.course_label", allow_blank=True)
    proposedInstructorName = serializers.SerializerMethodField()
    previousPreferredInstructorName = serializers.SerializerMethodField()
    previousAssignedInstructorName = serializers.SerializerMethodField()
    reasonLabel = serializers.CharField(source="get_reason_display")
    createdByName = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at")
    expiresAt = serializers.DateTimeField(source="expires_at")
    daysUntilExpires = serializers.SerializerMethodField()

    class Meta:
        model = InstructorAssignmentProposal
        fields = (
            "uuid",
            "enrollmentUuid",
            "studentUuid",
            "studentName",
            "studentPhone",
            "category",
            "courseLabel",
            "proposedInstructorName",
            "previousPreferredInstructorName",
            "previousAssignedInstructorName",
            "reason",
            "reasonLabel",
            "message",
            "createdByName",
            "createdAt",
            "expiresAt",
            "daysUntilExpires",
        )

    def get_studentName(self, proposal) -> str:
        return get_user_display_name(proposal.enrollment.user)

    def get_proposedInstructorName(self, proposal) -> str:
        return get_user_display_name(proposal.proposed_instructor.user)

    def get_previousPreferredInstructorName(self, proposal) -> str:
        if proposal.previous_preferred_instructor is None:
            return ""
        return get_user_display_name(proposal.previous_preferred_instructor.user)

    def get_previousAssignedInstructorName(self, proposal) -> str:
        if proposal.previous_assigned_instructor is None:
            return ""
        return get_user_display_name(proposal.previous_assigned_instructor.user)

    def get_createdByName(self, proposal) -> str:
        if proposal.created_by is None:
            return ""
        return get_user_display_name(proposal.created_by)

    def get_daysUntilExpires(self, proposal) -> int:
        expires_at = timezone.localtime(proposal.expires_at).date()
        return max((expires_at - timezone.localdate()).days, 0)


class SchoolDashboardSerializer(serializers.Serializer):
    # Each list is a capped preview; its *Count is the whole set a tile states.
    upcomingLessons = DrivingLessonSerializer(many=True)
    upcomingLessonsCount = serializers.IntegerField(min_value=0)
    tomorrowLessons = DrivingLessonSerializer(many=True)
    tomorrowLessonsCount = serializers.IntegerField(min_value=0)
    todayLessonsCount = serializers.IntegerField(min_value=0)
    myTodayLessons = DrivingLessonSerializer(many=True)
    pendingLessons = DrivingLessonSerializer(many=True)
    pendingLessonsCount = serializers.IntegerField(min_value=0)
    myPendingLessons = DrivingLessonSerializer(many=True)
    myStudents = InstructorDashboardStudentSerializer(many=True)
    studentsWaitingForInstructor = SchoolStudentWaitingInstructorItemSerializer(many=True)
    studentsWaitingForInstructorCount = serializers.IntegerField()
    studentsWithoutFirstLesson = FirstLessonPlanningStudentSerializer(many=True)
    studentsWithoutFirstLessonCount = serializers.IntegerField()
    pendingInstructorProposals = PendingInstructorProposalDashboardSerializer(many=True)
    pendingInstructorProposalsCount = serializers.IntegerField(min_value=0)
    overdueMessagesCount = serializers.IntegerField(min_value=0)
    overdueDocumentationCount = serializers.IntegerField(min_value=0)
    # Null where the reader may not open the inbox these count.
    operationsInboxCount = serializers.IntegerField(min_value=0, allow_null=True)
    operationsInboxOverdueCount = serializers.IntegerField(min_value=0, allow_null=True)
    announcements = serializers.DictField()
    students = serializers.DictField()
    staff = serializers.DictField()
    vehicles = serializers.DictField()
    finances = serializers.ListField(child=serializers.DictField())
    reviews = serializers.DictField()
    pricing = serializers.DictField()
    myAvailability = serializers.DictField()
    schoolAvailability = serializers.DictField()
