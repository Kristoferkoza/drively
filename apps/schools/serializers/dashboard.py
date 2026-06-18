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


class SchoolDashboardSerializer(serializers.Serializer):
    upcomingLessons = DrivingLessonSerializer(many=True)
    myTodayLessons = DrivingLessonSerializer(many=True)
    myPendingLessons = DrivingLessonSerializer(many=True)
    myStudents = InstructorDashboardStudentSerializer(many=True)
    announcements = serializers.DictField()
    students = serializers.DictField()
    staff = serializers.DictField()
    vehicles = serializers.DictField()
    finances = serializers.ListField(child=serializers.DictField())
    reviews = serializers.DictField()
    pricing = serializers.DictField()
    myAvailability = serializers.DictField()
    schoolAvailability = serializers.DictField()
