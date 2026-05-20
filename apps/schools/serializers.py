from rest_framework import serializers

from .constants import WORK_PERMISSION_LABELS
from .models import CourseEnrollment, DrivingSchool, SchoolStaffMembership


class DashboardNavSchoolSerializer(serializers.ModelSerializer):
    uuid = serializers.UUIDField(source="school.uuid")
    name = serializers.CharField(source="school.name")

    class Meta:
        model = SchoolStaffMembership
        fields = ("uuid", "name")


class DashboardNavStateSerializer(serializers.Serializer):
    hideLearningSection = serializers.BooleanField()
    unreadNotificationsCount = serializers.IntegerField(min_value=0)
    schools = DashboardNavSchoolSerializer(many=True)
    hasEnrollments = serializers.BooleanField()


class SchoolMembershipSerializer(serializers.ModelSerializer):
    uuid = serializers.UUIDField(source="school.uuid")
    schoolName = serializers.CharField(source="school.name")
    city = serializers.CharField(source="school.city")
    permissions = serializers.JSONField()

    class Meta:
        model = SchoolStaffMembership
        fields = ("uuid", "schoolName", "city", "permissions")


class SchoolMembershipDetailSerializer(serializers.ModelSerializer):
    uuid = serializers.UUIDField(source="school.uuid")
    schoolName = serializers.CharField(source="school.name")
    city = serializers.CharField(source="school.city")
    street = serializers.CharField(source="school.street")
    postalCode = serializers.CharField(source="school.postal_code")
    phone = serializers.CharField(source="school.phone")
    email = serializers.EmailField(source="school.email")
    permissions = serializers.JSONField()

    class Meta:
        model = SchoolStaffMembership
        fields = (
            "uuid",
            "schoolName",
            "city",
            "street",
            "postalCode",
            "phone",
            "email",
            "permissions",
        )


class CourseEnrollmentSerializer(serializers.ModelSerializer):
    courseLabel = serializers.CharField(source="course_label", allow_blank=True)
    startedAt = serializers.DateField(source="started_at")
    lastLessonAt = serializers.DateTimeField(source="last_lesson_at", allow_null=True)
    nextLessonAt = serializers.DateTimeField(source="next_lesson_at", allow_null=True)
    school = serializers.SerializerMethodField()
    instructor = serializers.SerializerMethodField()
    progress = serializers.SerializerMethodField()

    class Meta:
        model = CourseEnrollment
        fields = (
            "uuid",
            "category",
            "courseLabel",
            "status",
            "school",
            "instructor",
            "startedAt",
            "lastLessonAt",
            "nextLessonAt",
            "progress",
        )

    def get_school(self, enrollment):
        return {
            "name": enrollment.school.name,
            "city": enrollment.school.city,
        }

    def get_instructor(self, enrollment):
        return {
            "name": enrollment.instructor_name or "Instruktor nieprzypisany",
            "phone": enrollment.instructor_phone or None,
        }

    def get_progress(self, enrollment):
        return {
            "theory": {
                "done": enrollment.theory_done,
                "required": enrollment.theory_required,
            },
            "firstAid": {
                "done": enrollment.first_aid_done,
                "required": enrollment.first_aid_required,
            },
            "practice": {
                "done": enrollment.practice_done,
                "required": enrollment.practice_required,
            },
        }


class InstructorAffiliationSerializer(serializers.ModelSerializer):
    uuid = serializers.UUIDField(source="school.uuid")
    name = serializers.CharField(source="school.name")
    city = serializers.CharField(source="school.city")
    activeStudents = serializers.IntegerField(source="active_students_count")
    nextLessonAt = serializers.DateTimeField(source="next_lesson_at", allow_null=True)
    permissions = serializers.SerializerMethodField()

    class Meta:
        model = SchoolStaffMembership
        fields = (
            "uuid",
            "name",
            "city",
            "categories",
            "activeStudents",
            "nextLessonAt",
            "permissions",
        )

    def get_permissions(self, membership):
        return [
            label
            for key, label in WORK_PERMISSION_LABELS.items()
            if membership.permissions.get(key) is True
        ]


class UserConnectionsSerializer(serializers.Serializer):
    studentCourses = CourseEnrollmentSerializer(many=True)
    instructorAffiliations = InstructorAffiliationSerializer(many=True)
