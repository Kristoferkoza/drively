from rest_framework import serializers

from apps.common.db_scope import scope_bootstrap

from ...models import (
    DrivingSchool,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ...permissions import WORK_PERMISSION_PRESETS


class SchoolStaffJoinRequestApproveSerializer(serializers.Serializer):
    """The grant an approval hands out, never a default.

    The preset is required, because a grant is a decision and the unconditional default handed out thirteen permissions nobody chose.
    """

    preset = serializers.ChoiceField(choices=sorted(WORK_PERMISSION_PRESETS))


class SchoolStaffJoinRequestSerializer(serializers.ModelSerializer):
    firstName = serializers.CharField(source="user.first_name", allow_blank=True)
    lastName = serializers.CharField(source="user.last_name", allow_blank=True)
    email = serializers.EmailField(source="user.email")
    phoneNumber = serializers.CharField(source="user.phone", allow_blank=True)
    requestDate = serializers.DateTimeField(source="requested_at")

    class Meta:
        model = SchoolStaffJoinRequest
        fields = (
            "uuid",
            "firstName",
            "lastName",
            "email",
            "phoneNumber",
            "requestDate",
            "status",
        )


class MySchoolStaffJoinRequestSerializer(serializers.ModelSerializer):
    """The requester's own view of a join request.

    It identifies the school rather than the candidate, the caller already knowing who they are.
    """

    schoolName = serializers.CharField(source="school.name")
    schoolCity = serializers.CharField(source="school.city")
    requestDate = serializers.DateTimeField(source="requested_at")

    class Meta:
        model = SchoolStaffJoinRequest
        fields = ("uuid", "schoolName", "schoolCity", "status", "requestDate")


class SchoolStaffJoinRequestCreateSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=32, write_only=True)

    default_error_messages = {
        "invalid_code": "Nie znaleziono aktywnej szkoły o podanym kodzie.",
        "already_member": "Jesteś już pracownikiem tej szkoły.",
        # `revoked` is terminal, so an approval from such an account fails deep
        # in the service and the request is stuck pending: it is refused here,
        # before a request the school can never approve is created.
        "membership_revoked": (
            "Twoje członkostwo w tej szkole zostało zakończone i nie da się go "
            "wznowić przez ten link. Skontaktuj się bezpośrednio ze szkołą, aby "
            "ustalić dalsze kroki."
        ),
    }

    def validate_code(self, value):
        normalized_code = "".join(ch for ch in value.upper() if ch.isalnum())
        if len(normalized_code) != 10:
            raise serializers.ValidationError(
                self.error_messages["invalid_code"], code="invalid_code"
            )

        # A disabled code answers exactly like a wrong one: telling the caller
        # that the code is real but switched off is telling them the secret is
        # worth keeping.
        school = DrivingSchool.objects.filter(
            join_code=normalized_code,
            is_active=True,
            join_code_enabled=True,
        ).first()
        if school is None:
            raise serializers.ValidationError(
                self.error_messages["invalid_code"], code="invalid_code"
            )

        return school

    def validate(self, attrs):
        request = self.context["request"]
        school = attrs["code"]

        # Read before the school has entered the request's scope, so it needs
        # `scope_bootstrap()`: under the policy the query silently returns
        # nothing, and the SQLite lane has no policies to show it going dark.
        with scope_bootstrap():
            own_status = (
                SchoolStaffMembership.objects.filter(user=request.user, school=school)
                .order_by()
                .values_list("status", flat=True)
                .first()
            )

        if own_status == SchoolStaffMembershipStatus.ACTIVE:
            raise serializers.ValidationError(
                self.error_messages["already_member"], code="already_member"
            )
        if own_status == SchoolStaffMembershipStatus.REVOKED:
            raise serializers.ValidationError(
                self.error_messages["membership_revoked"], code="membership_revoked"
            )

        attrs["school"] = school
        attrs["existingRequest"] = SchoolStaffJoinRequest.objects.filter(
            user=request.user,
            school=school,
            status=SchoolStaffJoinRequestStatus.PENDING,
        ).first()
        return attrs

    def create(self, validated_data):
        existing_request = validated_data.get("existingRequest")
        if existing_request is not None:
            self.request_created = False
            return existing_request

        self.request_created = True
        return SchoolStaffJoinRequest.objects.create(
            user=self.context["request"].user,
            school=validated_data["school"],
        )

    def to_representation(self, instance):
        return SchoolStaffJoinRequestSerializer(instance).data
