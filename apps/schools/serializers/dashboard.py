from django.utils import timezone

from ..presenters.users import get_user_display_name
from .common import CourseEnrollment, serializers
from .lessons import DrivingLessonSerializer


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

    def get_fullName(self, enrollment):
        return get_user_display_name(enrollment.user)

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
    assignedInstructorUuid = serializers.UUIDField(source="assigned_instructor.uuid")
    assignedInstructorName = serializers.SerializerMethodField()
    assignedInstructorAt = serializers.DateTimeField(
        source="assigned_instructor_at",
        allow_null=True,
    )
    daysSinceInstructorAssigned = serializers.SerializerMethodField()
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
        )

    def get_fullName(self, enrollment):
        return get_user_display_name(enrollment.user)

    def get_assignedInstructorName(self, enrollment):
        return get_user_display_name(enrollment.assigned_instructor.user)

    def get_daysSinceInstructorAssigned(self, enrollment):
        if not enrollment.assigned_instructor_at:
            return 0

        assigned_at = timezone.localtime(enrollment.assigned_instructor_at).date()
        return max((timezone.localdate() - assigned_at).days, 0)


class SchoolDashboardSerializer(serializers.Serializer):
    upcomingLessons = DrivingLessonSerializer(many=True)
    myTodayLessons = DrivingLessonSerializer(many=True)
    myPendingLessons = DrivingLessonSerializer(many=True)
    myStudents = InstructorDashboardStudentSerializer(many=True)
    studentsWithoutFirstLesson = FirstLessonPlanningStudentSerializer(many=True)
    announcements = serializers.DictField()
    students = serializers.DictField()
    staff = serializers.DictField()
    vehicles = serializers.DictField()
    finances = serializers.ListField(child=serializers.DictField())
    reviews = serializers.DictField()
    pricing = serializers.DictField()
    myAvailability = serializers.DictField()
    schoolAvailability = serializers.DictField()
