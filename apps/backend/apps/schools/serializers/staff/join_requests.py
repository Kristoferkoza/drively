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
    """The grant an approval hands out, never a default (ONB-01).

    Approving used to write ``INSTRUCTOR_WORK_PERMISSIONS`` unconditionally, so a
    single click handed out thirteen permissions nobody chose, among them the
    price list and the school settings. The preset is required: a grant is a
    decision, and a request body without one is a 400 rather than a guess.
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
    """The requester's own view of a join request (QA-WEB-042).

    Unlike ``SchoolStaffJoinRequestSerializer``, this identifies the *school*
    rather than the candidate: the caller already knows who they are, they
    need to know which pending request is waiting for a decision.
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
        # `revoked` is a terminal membership state
        # (services/membership.py:_ALLOWED_TRANSITIONS): approving a join
        # request from an account in this state fails deep inside the domain
        # service with a message built from the enum values themselves, and
        # the request has no way out of the pending queue afterwards. The
        # rejection has to happen here, at submission, before a request the
        # school can never approve gets created at all (QA-WEB-038).
        "membership_revoked": (
            "Twoje członkostwo w tej szkole zostało zakończone i nie da się go "
            "wznowić przez ten link. Skontaktuj się bezpośrednio ze szkołą, aby "
            "ustalić dalsze kroki."
        ),
    }

    def validate_code(self, value):
        normalized_code = "".join(ch for ch in value.upper() if ch.isalnum())
        if len(normalized_code) != 10:
            raise serializers.ValidationError(self.error_messages["invalid_code"])

        # A disabled code answers exactly like a wrong one: telling the caller
        # that the code is real but switched off is telling them the secret is
        # worth keeping (ONB-03).
        school = DrivingSchool.objects.filter(
            join_code=normalized_code,
            is_active=True,
            join_code_enabled=True,
        ).first()
        if school is None:
            raise serializers.ValidationError(self.error_messages["invalid_code"])

        return school

    def validate(self, attrs):
        request = self.context["request"]
        school = attrs["code"]

        # The caller's own membership at the school they are trying to join,
        # by definition read before that school has entered the request's
        # scope: `SchoolStaffMembership` sits behind row level security keyed
        # on `app.current_school`/`app.current_user` (L26-SEC-09), and this
        # request has proved neither yet. Without `scope_bootstrap()` the
        # query below silently returns nothing under Postgres RLS - the fast
        # SQLite test lane has no policies, so a suite that never exercises
        # this against Postgres cannot see the check going dark.
        with scope_bootstrap():
            own_status = (
                SchoolStaffMembership.objects.filter(user=request.user, school=school)
                .order_by()
                .values_list("status", flat=True)
                .first()
            )

        if own_status == SchoolStaffMembershipStatus.ACTIVE:
            raise serializers.ValidationError(self.error_messages["already_member"])
        if own_status == SchoolStaffMembershipStatus.REVOKED:
            raise serializers.ValidationError(self.error_messages["membership_revoked"])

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
