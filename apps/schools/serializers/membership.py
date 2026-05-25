from .common import (
    SchoolStaffMembership,
    WorkPermissionsSerializerMixin,
    serializers,
)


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


class SchoolMembershipSerializer(
    WorkPermissionsSerializerMixin,
    serializers.ModelSerializer,
):
    uuid = serializers.UUIDField(source="school.uuid")
    schoolName = serializers.CharField(source="school.name")
    city = serializers.CharField(source="school.city")

    class Meta:
        model = SchoolStaffMembership
        fields = ("uuid", "schoolName", "city", "permissions")


class SchoolMembershipDetailSerializer(
    WorkPermissionsSerializerMixin,
    serializers.ModelSerializer,
):
    joinCode = serializers.CharField(source="school.join_code")
    uuid = serializers.UUIDField(source="school.uuid")
    schoolName = serializers.CharField(source="school.name")
    city = serializers.CharField(source="school.city")
    street = serializers.CharField(source="school.street")
    postalCode = serializers.CharField(source="school.postal_code")
    phone = serializers.CharField(source="school.phone")
    email = serializers.EmailField(source="school.email")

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
            "joinCode",
            "permissions",
        )
