from rest_framework import serializers

from ...models import SchoolStaffMembership
from ...permissions import WORK_PERMISSION_LABELS, has_school_permission
from ..staff.join_requests import MySchoolStaffJoinRequestSerializer
from .read import CourseEnrollmentSerializer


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

    def get_permissions(self, membership) -> list[str]:
        return [
            label
            for key, label in WORK_PERMISSION_LABELS.items()
            if has_school_permission(membership, key)
        ]


class UserConnectionsSerializer(serializers.Serializer):
    studentCourses = CourseEnrollmentSerializer(many=True)
    instructorAffiliations = InstructorAffiliationSerializer(many=True)
    # a request still waiting on a school is a distinct state from
    # "no affiliations at all", and this profile screen used to show the
    # latter for both.
    pendingJoinRequests = MySchoolStaffJoinRequestSerializer(many=True)


__all__ = ["InstructorAffiliationSerializer", "UserConnectionsSerializer"]
